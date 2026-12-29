import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import {
  confirmOrderAndIssueTickets,
  expireOverdueOrders,
  getOrderDetails,
} from '../../services/bookingService.js';

const uuidSchema = z.string().uuid('Mã đơn không hợp lệ.');

// Sinh mã giao dịch dạng số duy nhất gửi sang VNPAY (vnp_TxnRef)
function generatePaymentOrderCode() {
  return BigInt(Date.now() * 100 + Math.floor(Math.random() * 100));
}

// Các route xử lý thanh toán VNPAY Sandbox
export function createPaymentRoutes(prisma, { vnpayService, emailService, notifySeatsChanged }) {
  const router = Router();
  const requireCustomer = [requireAuth(prisma), requireRoles('CUSTOMER')];

  // Kiểm tra trạng thái cổng thanh toán
  router.get('/payments/availability', requireAuth(prisma), (_req, res) => {
    res.json({
      data: {
        available: vnpayService.isVnpayReady,
        vnpayConfigured: vnpayService.isVnpayReady,
        provider: vnpayService.isVnpayReady ? 'vnpay' : null,
      },
    });
  });

  // Tạo link chuyển hướng sang cổng thanh toán VNPAY Sandbox
  router.post('/orders/:id/payment', ...requireCustomer, async (req, res) => {
    const orderId = validate(uuidSchema, req.params.id);
    await expireOverdueOrders(prisma, notifySeatsChanged);

    if (!vnpayService.isVnpayReady) {
      throw new ApiError(
        503,
        'VNPAY_NOT_CONFIGURED',
        'Cổng thanh toán VNPAY Sandbox chưa được cấu hình trong .env.',
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.auth.user.id },
    });

    if (!order) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
    }

    if (order.status !== 'PENDING_PAYMENT' || order.expiresAt <= new Date()) {
      throw new ApiError(409, 'HOLD_EXPIRED', 'Đơn giữ ghế đã hết hạn.');
    }

    const requestHost = req.get('host');
    const requestProto = req.get('x-forwarded-proto') || req.protocol || 'http';
    const isLocalPublicUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
      vnpayService.publicApiUrl || '',
    );
    const returnBaseUrl =
      isLocalPublicUrl && requestHost && !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestHost)
        ? `${requestProto}://${requestHost}`
        : undefined;

    const paymentCode = order.paymentCode || generatePaymentOrderCode();
    const checkoutUrl = vnpayService.createPaymentUrl({
      orderCode: Number(paymentCode),
      amount: order.total,
      orderInfo: `Thanh toan ve Cinema ${order.code}`,
      ipAddress: req.ip || '127.0.0.1',
      createdAt: order.createdAt,
      expiresAt: order.expiresAt,
      returnBaseUrl,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentProvider: 'VNPAY_SANDBOX',
        paymentCode,
        paymentStatus: 'PENDING',
        checkoutUrl,
        updatedAt: new Date(),
      },
    });

    const updatedOrder = await getOrderDetails(prisma, order.id, req.auth.user.id);
    res.json({ data: updatedOrder });
  });

  // Trang trả về sau khi thanh toán xong trên VNPAY Sandbox
  router.get('/payments/vnpay/return', async (req, res) => {
    const result = vnpayService.verifyCallback(req.query);
    if (!result.valid) {
      return res
        .status(400)
        .type('html')
        .send('<h1>Chữ ký VNPAY không hợp lệ</h1><p>Vui lòng quay lại ứng dụng Cinema.</p>');
    }

    const order = await prisma.order.findUnique({
      where: { paymentCode: BigInt(result.orderCode) },
    });

    if (!order) {
      return res.status(404).type('html').send('<h1>Không tìm thấy đơn thanh toán</h1>');
    }

    if (result.isSuccess) {
      await confirmOrderAndIssueTickets(prisma, order.id, emailService, notifySeatsChanged);
    } else {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED', updatedAt: new Date() },
      });
    }

    const statusTitle = result.isSuccess
      ? 'Thanh toán VNPAY Sandbox thành công!'
      : 'Thanh toán chưa hoàn tất hoặc đã bị hủy';
    const statusDesc = result.isSuccess
      ? 'Đơn hàng đã được xác nhận và vé QR của bạn đã sẵn sàng.'
      : 'Đơn chưa được trừ tiền. Bạn có thể quay lại ứng dụng để thử lại hoặc hủy giữ ghế.';
    const webAppUrl = result.isSuccess
      ? `http://localhost:8081/ticket/${order.id}`
      : `http://localhost:8081/orders/${order.id}`;

    res.type('html').send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Cinema · Kết quả thanh toán VNPAY</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0B0D12; color: #F4F1EA; margin: 0; padding: 32px 20px; display: flex; justify-content: center; }
    .card { max-width: 440px; width: 100%; background: #151922; border: 1px solid #282E39; border-radius: 16px; padding: 24px; text-align: center; }
    h2 { color: ${result.isSuccess ? '#4FD1A5' : '#FF7188'}; margin-top: 0; }
    p { color: #A7AFBF; line-height: 1.6; }
    .btn { display: block; margin-top: 14px; padding: 13px 16px; border-radius: 10px; text-decoration: none; font-weight: 600; }
    .primary { background: #F4B860; color: #1c1710; }
    .secondary { background: #202633; color: #F4F1EA; border: 1px solid #282E39; }
  </style>
</head>
<body>
  <div class="card">
    <h2>${statusTitle}</h2>
    <p>${statusDesc}</p>
    <a class="btn primary" href="${webAppUrl}">${result.isSuccess ? 'Xem vé QR ngay (Web)' : 'Quay lại đơn hàng (Web)'}</a>
    <a class="btn secondary" href="cinema://orders/${order.id}">Mở trong ứng dụng Cinema (Điện thoại)</a>
  </div>
</body>
</html>`);
  });

  // IPN từ máy chủ VNPAY (server-to-server khi triển khai có tên miền HTTPS)
  router.get('/payments/vnpay/ipn', async (req, res) => {
    const result = vnpayService.verifyCallback(req.query);
    if (!result.valid) {
      return res.json({ RspCode: '97', Message: 'Invalid signature' });
    }

    const order = await prisma.order.findUnique({
      where: { paymentCode: BigInt(result.orderCode) },
    });

    if (!order) {
      return res.json({ RspCode: '01', Message: 'Order not found' });
    }

    if (result.isSuccess) {
      await confirmOrderAndIssueTickets(prisma, order.id, emailService, notifySeatsChanged);
    }

    res.json({ RspCode: '00', Message: 'Confirm success' });
  });

  return router;
}
