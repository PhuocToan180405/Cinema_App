import { ApiError } from '../middleware/errorHandler.js';

// Tự động hủy các đơn giữ ghế đã quá hạn 7 phút và mở lại ghế trống
export async function expireOverdueOrders(prisma, notifySeatsChanged = () => {}) {
  const now = new Date();
  const expiredOrders = await prisma.order.findMany({
    where: {
      status: 'PENDING_PAYMENT',
      expiresAt: { lte: now },
    },
    select: { id: true, showtimeId: true },
  });

  if (expiredOrders.length === 0) {
    return;
  }

  const orderIds = expiredOrders.map((order) => order.id);

  await prisma.$transaction([
    prisma.order.updateMany({
      where: { id: { in: orderIds }, status: 'PENDING_PAYMENT' },
      data: { status: 'EXPIRED', updatedAt: now },
    }),
    prisma.ticket.updateMany({
      where: { orderId: { in: orderIds }, status: 'PENDING' },
      data: { status: 'VOID' },
    }),
    prisma.showtimeSeat.updateMany({
      where: { orderId: { in: orderIds }, status: 'HELD' },
      data: { status: 'AVAILABLE', orderId: null },
    }),
  ]);

  const affectedShowtimeIds = [...new Set(expiredOrders.map((order) => order.showtimeId))];
  for (const showtimeId of affectedShowtimeIds) {
    notifySeatsChanged(showtimeId);
  }

  // Tự dọn các đơn giữ ghế hết hạn / tự hủy quá 1 giờ để bảng orders không bị rác
  const cleanupCutoff = new Date(now.getTime() - 60 * 60 * 1000);
  await prisma.order.deleteMany({
    where: {
      status: { in: ['EXPIRED', 'CANCELLED'] },
      amountReceived: 0,
      updatedAt: { lte: cleanupCutoff },
    },
  });
}

// Xác nhận thanh toán thành công, khóa ghế thành SOLD và kích hoạt vé QR
export async function confirmOrderAndIssueTickets(
  prisma,
  orderId,
  emailService,
  notifySeatsChanged,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      tickets: { orderBy: { label: 'asc' } },
      user: true,
    },
  });

  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
  }

  if (order.status === 'CONFIRMED') {
    return order;
  }

  if (order.status !== 'PENDING_PAYMENT') {
    throw new ApiError(
      409,
      'ORDER_NOT_PENDING',
      'Đơn hàng này không còn ở trạng thái chờ thanh toán.',
    );
  }

  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CONFIRMED',
        paymentStatus: 'SUCCEEDED',
        amountReceived: order.total,
        updatedAt: new Date(),
      },
    }),
    prisma.ticket.updateMany({
      where: { orderId: order.id },
      data: { status: 'VALID' },
    }),
    prisma.showtimeSeat.updateMany({
      where: { orderId: order.id },
      data: { status: 'SOLD' },
    }),
  ]);

  notifySeatsChanged(order.showtimeId);

  // Gửi email xác nhận đặt vé (nếu gửi mail lỗi cũng không làm hủy vé đã mua)
  try {
    const seatLabels = order.tickets.map((ticket) => ticket.label);
    await emailService.sendBookingConfirmation(order.user, order, seatLabels);
  } catch (error) {
    console.error('Không gửi được email xác nhận đơn:', error?.message || error);
  }

  return order;
}

// Lấy thông tin chi tiết 1 đơn đặt vé trả về cho ứng dụng
export async function getOrderDetails(prisma, orderId, userId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      tickets: { orderBy: { label: 'asc' } },
    },
  });

  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn đặt vé.');
  }

  return {
    id: order.id,
    code: order.code,
    showtimeId: order.showtimeId,
    cinemaId: order.cinemaId,
    status: order.status,
    expiresAt: order.expiresAt,
    total: order.total,
    currency: order.currency,
    snapshot: order.snapshot,
    createdAt: order.createdAt,
    serverTime: new Date().toISOString(),
    items: order.tickets.map((ticket) => ({
      id: ticket.id,
      seatId: ticket.seatId,
      label: ticket.label,
      type: ticket.seatType,
      price: ticket.price,
    })),
    payment: order.paymentProvider
      ? {
          status: order.paymentStatus,
          provider: order.paymentProvider,
          checkoutUrl: order.status === 'PENDING_PAYMENT' ? order.checkoutUrl : null,
          amountReceived: order.amountReceived,
        }
      : null,
  };
}
