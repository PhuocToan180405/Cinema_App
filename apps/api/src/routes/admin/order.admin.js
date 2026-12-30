import { Router } from 'express';
import { ApiError } from '../../middleware/errorHandler.js';
import { expireOverdueOrders } from '../../services/bookingService.js';
import { buildConfirmedOrderFilter } from './revenue.admin.js';

// Tra cứu danh sách và chi tiết các đơn vé đã thanh toán dành cho Admin
export function createAdminOrderRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();

  router.get('/admin/orders', async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const searchKeyword = String(req.query.q || '').trim();
    const { whereCondition } = buildConfirmedOrderFilter(req.query);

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
      take: 100,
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
    const orderId = Number(req.params.id);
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
