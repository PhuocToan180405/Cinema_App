import { Router } from 'express';
import { z } from 'zod';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import { expireOverdueOrders } from '../../services/bookingService.js';

const uuidSchema = z.string().uuid('Mã đơn hàng không hợp lệ.');

// Chuyển mốc thời gian sang khóa ngày (YYYY-MM-DD) và tháng (YYYY-MM) theo giờ Việt Nam
function toVnParts(dateValue) {
  const vnDate = new Date(new Date(dateValue).getTime() + 7 * 60 * 60 * 1000);
  const iso = vnDate.toISOString();
  return {
    dayKey: iso.slice(0, 10),
    dayLabel: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
    monthKey: iso.slice(0, 7),
    monthLabel: `${iso.slice(5, 7)}/${iso.slice(0, 4)}`,
  };
}

// Thống kê doanh thu (tổng, theo ngày, theo tháng, theo phim) và tra cứu danh sách đơn vé
export function createAdminOrderRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();

  router.get('/admin/order-stats', async (_req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const activeStatuses = ['CONFIRMED', 'PENDING_PAYMENT'];
    const [totalOrders, confirmedOrders] = await Promise.all([
      prisma.order.count({ where: { status: { in: activeStatuses } } }),
      prisma.order.findMany({
        where: { status: 'CONFIRMED' },
        select: {
          id: true,
          total: true,
          createdAt: true,
          snapshot: true,
          showtime: {
            select: {
              movieId: true,
              movie: { select: { title: true } },
            },
          },
          _count: { select: { tickets: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const todayParts = toVnParts(new Date());
    let received = 0;
    let todayRevenue = 0;
    let todayOrders = 0;
    let monthRevenue = 0;
    let monthOrders = 0;

    const dayMap = new Map();
    const monthMap = new Map();
    const movieMap = new Map();

    for (const order of confirmedOrders) {
      const amount = order.total || 0;
      const ticketCount = order._count.tickets || 0;
      const parts = toVnParts(order.createdAt);

      received += amount;
      if (parts.dayKey === todayParts.dayKey) {
        todayRevenue += amount;
        todayOrders += 1;
      }
      if (parts.monthKey === todayParts.monthKey) {
        monthRevenue += amount;
        monthOrders += 1;
      }

      const dayEntry = dayMap.get(parts.dayKey) || {
        key: parts.dayKey,
        label: parts.dayLabel,
        revenue: 0,
        orders: 0,
        tickets: 0,
      };
      dayEntry.revenue += amount;
      dayEntry.orders += 1;
      dayEntry.tickets += ticketCount;
      dayMap.set(parts.dayKey, dayEntry);

      const monthEntry = monthMap.get(parts.monthKey) || {
        key: parts.monthKey,
        label: 'Tháng ' + parts.monthLabel,
        revenue: 0,
        orders: 0,
        tickets: 0,
      };
      monthEntry.revenue += amount;
      monthEntry.orders += 1;
      monthEntry.tickets += ticketCount;
      monthMap.set(parts.monthKey, monthEntry);

      const movieId = order.showtime?.movieId || 'unknown';
      const movieTitle =
        order.showtime?.movie?.title || order.snapshot?.title || 'Phim không xác định';
      const movieEntry = movieMap.get(movieId) || {
        key: movieId,
        label: movieTitle,
        revenue: 0,
        orders: 0,
        tickets: 0,
      };
      movieEntry.revenue += amount;
      movieEntry.orders += 1;
      movieEntry.tickets += ticketCount;
      movieMap.set(movieId, movieEntry);
    }

    const byDay = [...dayMap.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, 7);
    const byMonth = [...monthMap.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, 6);
    const byMovie = [...movieMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    res.json({
      data: {
        orders: totalOrders,
        confirmed: confirmedOrders.length,
        received,
        todayRevenue,
        todayOrders,
        monthRevenue,
        monthOrders,
        byDay,
        byMonth,
        byMovie,
      },
    });
  });

  router.get('/admin/orders', async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);
    const searchKeyword = String(req.query.q || '').trim();
    const statusFilter = String(req.query.status || '').trim();

    const whereCondition = {
      status: statusFilter ? statusFilter : { in: ['CONFIRMED', 'PENDING_PAYMENT'] },
    };
    if (searchKeyword) {
      whereCondition.OR = [
        { code: { contains: searchKeyword } },
        { user: { name: { contains: searchKeyword } } },
        { user: { email: { contains: searchKeyword } } },
      ];
    }

    const orders = await prisma.order.findMany({
      where: whereCondition,
      include: {
        user: { select: { name: true, email: true } },
        tickets: { orderBy: { label: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({
      data: orders.map((order) => ({
        id: order.id,
        code: order.code,
        status: order.status,
        total: order.total,
        snapshot: order.snapshot,
        createdAt: order.createdAt,
        customerName: order.user.name,
        customerEmail: order.user.email,
        seats: order.tickets.map((ticket) => ticket.label).join(', '),
      })),
    });
  });

  router.get('/admin/orders/:id', async (req, res) => {
    const orderId = validate(uuidSchema, req.params.id);
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { name: true, email: true } },
        tickets: { orderBy: { label: 'asc' } },
      },
    });

    if (!order) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
    }

    res.json({
      data: {
        id: order.id,
        code: order.code,
        status: order.status,
        total: order.total,
        snapshot: order.snapshot,
        createdAt: order.createdAt,
        customerName: order.user.name,
        customerEmail: order.user.email,
        items: order.tickets.map((ticket) => ({
          id: ticket.id,
          seatId: ticket.seatId,
          label: ticket.label,
          type: ticket.seatType,
          price: ticket.price,
        })),
        payment: order.paymentProvider
          ? {
              provider: order.paymentProvider,
              status: order.paymentStatus,
              amountReceived: order.amountReceived,
            }
          : null,
        tickets:
          order.status === 'CONFIRMED'
            ? order.tickets.map((ticket) => ({
                id: ticket.id,
                code: ticket.code,
                status: ticket.status,
              }))
            : [],
      },
    });
  });

  return router;
}
