import { Router } from 'express';
import { z } from 'zod';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import { expireOverdueOrders } from '../../services/bookingService.js';

const uuidSchema = z.string().uuid('Mã đơn hàng không hợp lệ.');

// Thống kê doanh thu và tra cứu danh sách đơn vé
export function createAdminOrderRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();

  router.get('/admin/order-stats', async (_req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const activeStatuses = ['CONFIRMED', 'PENDING_PAYMENT'];
    const [totalOrders, confirmedOrders, revenueAggregate] = await Promise.all([
      prisma.order.count({ where: { status: { in: activeStatuses } } }),
      prisma.order.count({ where: { status: 'CONFIRMED' } }),
      prisma.order.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { total: true },
      }),
    ]);

    res.json({
      data: {
        orders: totalOrders,
        confirmed: confirmedOrders,
        received: revenueAggregate._sum.total || 0,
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
