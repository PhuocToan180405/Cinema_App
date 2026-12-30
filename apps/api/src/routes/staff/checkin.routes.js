import { Router } from 'express';
import { scanTicketSchema } from '@cinema/contracts/booking.js';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

const CHECKIN_OPEN_BEFORE_MINUTES = 30;

// Định dạng giờ chiếu theo múi giờ Việt Nam (HH:mm)
function formatVnTime(dateValue) {
  return new Date(dateValue).toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Định dạng ngày chiếu theo múi giờ Việt Nam (dd/MM)
function formatVnDate(dateValue) {
  return new Date(dateValue).toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
  });
}

// Chức năng nhân viên kiểm vé QR (chỉ dành cho STAFF)
export function createCheckinRoutes(prisma) {
  const router = Router();
  router.use('/staff', requireAuth(prisma), requireRoles('STAFF'));

  // Hàm tìm vé theo mã QR / mã vé và kiểm tra trạng thái + khung giờ mở cửa soát vé
  async function findValidTicket(rawCode) {
    const normalizedCode = rawCode.trim().toUpperCase();

    const ticket = await prisma.ticket.findUnique({
      where: { code: normalizedCode },
      include: {
        order: true,
        showtime: {
          include: {
            auditorium: { include: { cinema: true } },
          },
        },
      },
    });

    if (!ticket) {
      throw new ApiError(404, 'TICKET_NOT_FOUND', 'Không tìm thấy mã vé này trong hệ thống.');
    }

    if (ticket.status === 'CHECKED_IN') {
      throw new ApiError(409, 'TICKET_USED', 'Vé này đã được soát vào rạp trước đó.');
    }

    if (ticket.status !== 'VALID' || ticket.order.status !== 'CONFIRMED') {
      throw new ApiError(409, 'TICKET_INVALID', 'Vé không còn hiệu lực.');
    }

    const now = new Date();
    const { startsAt, endsAt, status: showtimeStatus } = ticket.showtime;

    if (showtimeStatus === 'CANCELLED') {
      throw new ApiError(
        409,
        'SHOWTIME_CANCELLED',
        'Suất chiếu này đã bị hủy, vé không còn hiệu lực.',
      );
    }

    if (now >= endsAt) {
      throw new ApiError(409, 'SHOWTIME_ENDED', 'Suất chiếu đã kết thúc, vé đã hết hạn sử dụng.');
    }

    const openAt = new Date(startsAt.getTime() - CHECKIN_OPEN_BEFORE_MINUTES * 60 * 1000);
    if (now < openAt) {
      throw new ApiError(
        409,
        'CHECKIN_TOO_EARLY',
        `Chưa đến giờ mở cửa soát vé. Suất chiếu lúc ${formatVnTime(startsAt)} ngày ${formatVnDate(startsAt)} — chỉ mở cửa trước ${CHECKIN_OPEN_BEFORE_MINUTES} phút (từ ${formatVnTime(openAt)}).`,
      );
    }

    return ticket;
  }

  // Bước 1: Kiểm tra thông tin vé trước khi cho vào phòng
  router.post('/staff/tickets/inspect', async (req, res) => {
    const input = validate(scanTicketSchema, req.body);
    const ticket = await findValidTicket(input.code);

    res.json({
      data: {
        id: ticket.id,
        code: ticket.code,
        status: ticket.status,
        label: ticket.label,
        snapshot: ticket.order.snapshot,
        cinemaName: ticket.showtime.auditorium.cinema.name,
      },
    });
  });

  // Bước 2: Xác nhận cho khách vào rạp (đánh dấu vé đã sử dụng)
  router.post('/staff/tickets/check-in', async (req, res) => {
    const input = validate(scanTicketSchema, req.body);
    const ticket = await findValidTicket(input.code);

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: 'CHECKED_IN',
        checkedInBy: req.auth.user.id,
        checkedInAt: new Date(),
      },
    });

    res.json({
      data: {
        id: ticket.id,
        code: ticket.code,
        status: 'CHECKED_IN',
        label: ticket.label,
        snapshot: ticket.order.snapshot,
        cinemaName: ticket.showtime.auditorium.cinema.name,
      },
    });
  });

  return router;
}
