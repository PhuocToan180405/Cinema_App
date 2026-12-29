import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import QRCode from 'qrcode';
import { holdSeatsSchema } from '@cinema/contracts/booking.js';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import { expireOverdueOrders, getOrderDetails } from '../../services/bookingService.js';

const uuidSchema = z.string().uuid('Mã đơn không hợp lệ.');

// Các route đặt ghế, xem đơn, hủy đơn và lấy vé QR của Khách hàng
export function createOrderRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();
  const requireCustomer = [requireAuth(prisma), requireRoles('CUSTOMER')];

  // Giữ ghế trong 7 phút
  router.post('/orders/holds', ...requireCustomer, async (req, res) => {
    const input = validate(holdSeatsSchema, req.body);
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const existingPendingOrder = await prisma.order.findFirst({
      where: {
        userId: req.auth.user.id,
        status: 'PENDING_PAYMENT',
        expiresAt: { gt: new Date() },
      },
    });

    if (existingPendingOrder) {
      throw new ApiError(
        409,
        'ACTIVE_ORDER_EXISTS',
        'Bạn đang có một đơn giữ ghế chưa thanh toán. Hãy hoàn tất hoặc hủy đơn đó trước.',
        { orderId: existingPendingOrder.id },
      );
    }

    const showtime = await prisma.showtime.findUnique({
      where: { id: input.showtimeId },
      include: {
        movie: true,
        auditorium: { include: { cinema: true } },
      },
    });

    if (!showtime || showtime.status !== 'ON_SALE' || showtime.startsAt <= new Date()) {
      throw new ApiError(409, 'SHOWTIME_UNAVAILABLE', 'Suất chiếu không còn mở bán.');
    }

    const createdOrderId = await prisma.$transaction(async (tx) => {
      const selectedSeats = await tx.showtimeSeat.findMany({
        where: {
          showtimeId: showtime.id,
          seatId: { in: input.seatIds },
        },
        include: { seat: true },
      });

      if (selectedSeats.length !== input.seatIds.length) {
        throw new ApiError(400, 'INVALID_SEATS', 'Ghế không thuộc suất chiếu này.');
      }

      const hasUnavailableSeat = selectedSeats.some((item) => item.status !== 'AVAILABLE');
      if (hasUnavailableSeat) {
        throw new ApiError(
          409,
          'SEAT_UNAVAILABLE',
          'Có ghế vừa được người khác giữ hoặc mua. Hãy chọn lại ghế khác.',
        );
      }

      const totalAmount = selectedSeats.reduce((sum, item) => sum + item.price, 0);
      const orderCode = 'CN-' + randomBytes(5).toString('hex').toUpperCase();
      const expiresAt = new Date(Date.now() + 7 * 60 * 1000);

      const snapshot = {
        title: showtime.movie.title,
        posterPath: showtime.movie.posterPath,
        ageRating: showtime.movie.ageRating,
        durationMinutes: showtime.movie.durationMinutes,
        cinemaName: showtime.auditorium.cinema.name,
        address: showtime.auditorium.cinema.address,
        auditoriumName: showtime.auditorium.name,
        format: showtime.format,
        startsAt: showtime.startsAt,
      };

      const newOrder = await tx.order.create({
        data: {
          code: orderCode,
          userId: req.auth.user.id,
          showtimeId: showtime.id,
          cinemaId: showtime.auditorium.cinemaId,
          status: 'PENDING_PAYMENT',
          expiresAt,
          total: totalAmount,
          snapshot,
        },
      });

      // Tạo sẵn dòng vé chờ thanh toán cho từng ghế (khi thanh toán xong sẽ chuyển sang VALID)
      await tx.ticket.createMany({
        data: selectedSeats.map((item) => ({
          orderId: newOrder.id,
          showtimeId: showtime.id,
          seatId: item.seatId,
          label: item.seat.rowLabel + item.seat.seatNumber,
          seatType: item.seat.type,
          price: item.price,
          code: 'VE-' + randomBytes(6).toString('hex').toUpperCase(),
          status: 'PENDING',
        })),
      });

      await tx.showtimeSeat.updateMany({
        where: { showtimeId: showtime.id, seatId: { in: input.seatIds } },
        data: { status: 'HELD', orderId: newOrder.id },
      });

      return newOrder.id;
    });

    notifySeatsChanged(showtime.id);
    const orderData = await getOrderDetails(prisma, createdOrderId, req.auth.user.id);
    res.status(201).json({ data: orderData });
  });

  // Danh sách đơn vé của khách hàng (Sắp tới / Lịch sử)
  router.get('/orders', ...requireCustomer, async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);
    const viewMode = String(req.query.view || 'all');
    const now = new Date();

    const orders = await prisma.order.findMany({
      where: { userId: req.auth.user.id },
      include: {
        tickets: { orderBy: { label: 'asc' } },
        showtime: { select: { startsAt: true, endsAt: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Không hiển thị các đơn giữ ghế hết hạn / tự hủy chưa thanh toán vào lịch sử vé của khách
    const filtered = orders.filter((order) => {
      const isActiveHold = order.status === 'PENDING_PAYMENT' && order.expiresAt > now;
      const isConfirmed = order.status === 'CONFIRMED';

      if (viewMode === 'upcoming') {
        return isActiveHold || (isConfirmed && order.showtime.endsAt > now);
      }
      if (viewMode === 'history') {
        return isConfirmed && order.showtime.endsAt <= now;
      }
      return isConfirmed || isActiveHold;
    });

    const formatted = filtered.map((order) => ({
      id: order.id,
      code: order.code,
      status: order.status,
      total: order.total,
      snapshot: order.snapshot,
      createdAt: order.createdAt,
      seats: order.tickets.map((ticket) => ticket.label).join(', '),
    }));

    res.json({ data: formatted });
  });

  // Chi tiết 1 đơn đặt vé
  router.get('/orders/:id', ...requireCustomer, async (req, res) => {
    const orderId = validate(uuidSchema, req.params.id);
    await expireOverdueOrders(prisma, notifySeatsChanged);
    const orderData = await getOrderDetails(prisma, orderId, req.auth.user.id);
    res.json({ data: orderData });
  });

  // Hủy đơn đang giữ ghế
  router.post('/orders/:id/cancel', ...requireCustomer, async (req, res) => {
    const orderId = validate(uuidSchema, req.params.id);
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.auth.user.id },
    });

    if (!order) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
    }

    if (order.status === 'PENDING_PAYMENT') {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: { status: 'CANCELLED', updatedAt: new Date() },
        }),
        prisma.ticket.updateMany({
          where: { orderId: order.id },
          data: { status: 'VOID' },
        }),
        prisma.showtimeSeat.updateMany({
          where: { orderId: order.id, status: 'HELD' },
          data: { status: 'AVAILABLE', orderId: null },
        }),
      ]);
      notifySeatsChanged(order.showtimeId);
    }

    const updatedOrder = await getOrderDetails(prisma, order.id, req.auth.user.id);
    res.json({ data: updatedOrder });
  });

  // Lấy danh sách vé điện tử kèm hình mã QR
  router.get('/orders/:id/tickets', ...requireCustomer, async (req, res) => {
    const orderId = validate(uuidSchema, req.params.id);

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.auth.user.id },
      include: {
        tickets: { orderBy: { label: 'asc' } },
      },
    });

    if (!order) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
    }

    const issuedTickets =
      order.status === 'CONFIRMED'
        ? order.tickets
        : order.tickets.filter(
            (ticket) => ticket.status === 'VALID' || ticket.status === 'CHECKED_IN',
          );

    const ticketsWithQr = [];
    for (const ticket of issuedTickets) {
      const qrImage = await QRCode.toDataURL(ticket.code, {
        margin: 3,
        width: 320,
      });

      ticketsWithQr.push({
        id: ticket.id,
        code: ticket.code,
        status: ticket.status,
        label: ticket.label,
        price: ticket.price,
        qrImage,
      });
    }

    res.json({
      data: {
        order: {
          id: order.id,
          code: order.code,
          status: order.status,
          snapshot: order.snapshot,
          paymentProvider: order.paymentProvider || null,
        },
        tickets: ticketsWithQr,
      },
    });
  });

  return router;
}
