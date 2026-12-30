import { Router } from 'express';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { ApiError } from '../../middleware/errorHandler.js';
import {
  confirmOrderAndIssueTickets,
  expireOverdueOrders,
  getOrderDetails,
} from '../../services/bookingService.js';

// Sinh mã giao dịch dạng số duy nhất gửi sang VNPAY (vnp_TxnRef)
function generatePaymentOrderCode() {
  return BigInt(Date.now() * 100 + Math.floor(Math.random() * 100));
}

// Các route xử lý thanh toán VNPAY Sandbox
export function createPaymentRoutes(prisma, { vnpayService, emailService, notifySeatsChanged }) {
  const router = Router();
  const requireCustomer = [requireAuth(prisma), requireRoles('CUSTOMER')];
  const returnUrls = new Map();

  // Tạo link chuyển hướng sang cổng thanh toán VNPAY Sandbox
  router.post('/orders/:id/payment', ...requireCustomer, async (req, res) => {
    const orderId = Number(req.params.id);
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

    // Lưu lại địa chỉ màn hình đơn hàng của app/web để thanh toán xong chuyển thẳng về đó
    if (typeof req.body?.returnUrl === 'string' && req.body.returnUrl.trim()) {
      returnUrls.set(order.id, req.body.returnUrl.trim());
    }

    // Nếu điện thoại đang gọi qua địa chỉ IP mạng LAN (không phải localhost) thì dùng IP đó làm link trả về
    const requestHost = req.get('host') || '';
    const isPhoneLanCall =
      requestHost && !requestHost.startsWith('localhost') && !requestHost.startsWith('127.0.0.1');
    const returnBaseUrl = isPhoneLanCall ? `${req.protocol}://${requestHost}` : undefined;

    const paymentCode = order.paymentCode || generatePaymentOrderCode();
    const checkoutUrl = vnpayService.createPaymentUrl({
      orderCode: Number(paymentCode),
      amount: order.total,
      orderInfo: `Thanh toan ve Cinema ${order.code}`,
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

  // Nhận kết quả từ VNPAY Sandbox, cập nhật đơn rồi chuyển thẳng về lại ứng dụng
  router.get('/payments/vnpay/return', async (req, res) => {
    const result = vnpayService.verifyCallback(req.query);
    if (!result.valid) {
      return res.status(400).send('Chữ ký VNPAY không hợp lệ.');
    }

    const order = await prisma.order.findUnique({
      where: { paymentCode: BigInt(result.orderCode) },
    });

    if (!order) {
      return res.status(404).send('Không tìm thấy đơn thanh toán.');
    }

    if (result.isSuccess) {
      await confirmOrderAndIssueTickets(prisma, order.id, emailService, notifySeatsChanged);
    } else {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED', updatedAt: new Date() },
      });
    }

    const redirectUrl = returnUrls.get(order.id) || `http://localhost:8081/orders/${order.id}`;
    returnUrls.delete(order.id);
    return res.redirect(redirectUrl);
  });

  return router;
}
