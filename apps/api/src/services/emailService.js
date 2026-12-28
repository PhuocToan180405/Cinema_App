import { randomInt } from 'node:crypto';
import nodemailer from 'nodemailer';

// Dịch vụ gửi email & mã OTP 6 chữ số (lưu trực tiếp các cột otp_* trên bảng users)
export function createEmailService(config) {
  const isSmtpConfigured =
    config.EMAIL_PROVIDER === 'smtp' &&
    Boolean(config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASSWORD && config.SMTP_FROM);

  const transporter = isSmtpConfigured
    ? nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        auth: {
          user: config.SMTP_USER,
          pass: config.SMTP_PASSWORD,
        },
      })
    : null;

  // Gửi email cơ bản; nếu chưa cấu hình SMTP thì in ra console để vẫn test/demo được
  async function sendMail({ to, subject, text }) {
    if (!transporter) {
      console.log('----------------------------------------');
      console.log(`[DEMO EMAIL - CHƯA BẬT SMTP] Gửi tới: ${to}`);
      console.log(`Tiêu đề: ${subject}`);
      console.log(text);
      console.log('----------------------------------------');
      return { sent: true, mode: 'console' };
    }

    await transporter.sendMail({
      from: config.SMTP_FROM,
      to,
      subject,
      text,
    });
    return { sent: true, mode: 'smtp' };
  }

  // Tạo mã OTP 6 chữ số, lưu lên tài khoản và gửi email ngay
  async function createAndSendOtp(prisma, user, purpose) {
    const otpCode = String(randomInt(100000, 1000000));
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // Hết hạn sau 15 phút

    await prisma.user.update({
      where: { id: user.id },
      data: {
        otpCode,
        otpPurpose: purpose,
        otpExpiresAt,
        otpAttempts: 0,
      },
    });

    const actionLabel = purpose === 'VERIFY_EMAIL' ? 'xác minh email' : 'đặt lại mật khẩu';
    await sendMail({
      to: user.email,
      subject: `Cinema · Mã OTP ${actionLabel}`,
      text: `Mã OTP ${actionLabel} của bạn là: ${otpCode}\n\nMã có hiệu lực trong 15 phút.`,
    });

    return otpCode;
  }

  // Kiểm tra mã OTP người dùng nhập
  async function verifyOtp(prisma, userId, purpose, inputCode) {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.otpCode || user.otpPurpose !== purpose) {
      return false;
    }

    if (!user.otpExpiresAt || user.otpExpiresAt <= new Date() || user.otpAttempts >= 5) {
      return false;
    }

    if (user.otpCode !== inputCode.trim()) {
      await prisma.user.update({
        where: { id: userId },
        data: { otpAttempts: { increment: 1 } },
      });
      return false;
    }

    // Xóa mã OTP sau khi xác minh thành công
    await prisma.user.update({
      where: { id: userId },
      data: {
        otpCode: null,
        otpPurpose: null,
        otpExpiresAt: null,
        otpAttempts: 0,
      },
    });
    return true;
  }

  // Gửi email xác nhận đặt vé
  async function sendBookingConfirmation(user, order, seatLabels) {
    const snapshot = order.snapshot;
    const showtimeText = new Date(snapshot.startsAt).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

    await sendMail({
      to: user.email,
      subject: `Cinema · Xác nhận đặt vé ${order.code}`,
      text: [
        `Xin chào ${user.name},`,
        `Đơn đặt vé ${order.code} đã được xác nhận thanh toán.`,
        `Phim: ${snapshot.title}`,
        `Rạp: ${snapshot.cinemaName} - ${snapshot.auditoriumName}`,
        `Suất chiếu: ${showtimeText}`,
        `Ghế: ${seatLabels.join(', ')}`,
        `Tổng tiền: ${order.total.toLocaleString('vi-VN')}đ`,
        '',
        'Mở ứng dụng Cinema -> Vé của tôi để xem mã QR vào rạp.',
      ].join('\n'),
    });
  }

  return {
    isConfigured: isSmtpConfigured,
    sendMail,
    createAndSendOtp,
    verifyOtp,
    sendBookingConfirmation,
  };
}
