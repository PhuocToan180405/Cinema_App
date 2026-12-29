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

  router.get('/admin/order-stats', async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const city = String(req.query.city || '').trim();
    const ward = String(req.query.ward || '').trim();
    const cinemaId = String(req.query.cinemaId || '').trim();
    const movieIdFilter = String(req.query.movieId || '').trim();
    const period = String(req.query.period || 'all').trim();

    const baseWhere = { status: 'CONFIRMED' };
    if (cinemaId) {
      baseWhere.cinemaId = cinemaId;
    } else if (city || ward) {
      baseWhere.cinema = {
        ...(city ? { city } : {}),
        ...(ward ? { ward } : {}),
      };
    }
    if (movieIdFilter) {
      baseWhere.showtime = { movieId: movieIdFilter };
    }

    // Xác định khung thời gian lọc theo giờ Việt Nam (+07:00)
    const todayParts = toVnParts(new Date());
    const [curYear, curMonth] = todayParts.monthKey.split('-').map(Number);
    const startOfToday = new Date(`${todayParts.dayKey}T00:00:00+07:00`);
    const startOfThisMonth = new Date(`${todayParts.monthKey}-01T00:00:00+07:00`);
    const prevYear = curMonth === 1 ? curYear - 1 : curYear;
    const prevMonth = String(curMonth === 1 ? 12 : curMonth - 1).padStart(2, '0');
    const startOfLastMonth = new Date(`${prevYear}-${prevMonth}-01T00:00:00+07:00`);

    const where = { ...baseWhere };
    if (period === 'today') {
      where.createdAt = { gte: startOfToday };
    } else if (period === '7d') {
      where.createdAt = { gte: new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000) };
    } else if (period === 'this_month') {
      where.createdAt = { gte: startOfThisMonth };
    } else if (period === 'last_month') {
      where.createdAt = { gte: startOfLastMonth, lt: startOfThisMonth };
    }

    const confirmedOrders = await prisma.order.findMany({
      where,
      select: {
        id: true,
        total: true,
        createdAt: true,
        snapshot: true,
        cinemaId: true,
        cinema: { select: { id: true, name: true, city: true, ward: true } },
        showtime: {
          select: {
            movieId: true,
            movie: { select: { title: true } },
          },
        },
        _count: { select: { tickets: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    let received = 0;
    let totalTickets = 0;
    let todayRevenue = 0;
    let todayOrders = 0;
    let monthRevenue = 0;
    let monthOrders = 0;

    const dayMap = new Map();
    const monthMap = new Map();
    const movieMap = new Map();
    const cinemaMap = new Map();

    for (const order of confirmedOrders) {
      const amount = order.total || 0;
      const ticketCount = order._count.tickets || 0;
      const parts = toVnParts(order.createdAt);

      received += amount;
      totalTickets += ticketCount;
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

      const mId = order.showtime?.movieId || 'unknown';
      const movieTitle =
        order.showtime?.movie?.title || order.snapshot?.title || 'Phim không xác định';
      const movieEntry = movieMap.get(mId) || {
        key: mId,
        label: movieTitle,
        revenue: 0,
        orders: 0,
        tickets: 0,
      };
      movieEntry.revenue += amount;
      movieEntry.orders += 1;
      movieEntry.tickets += ticketCount;
      movieMap.set(mId, movieEntry);

      const cId = order.cinema?.id || order.cinemaId || 'unknown';
      const cLabel = order.cinema
        ? `${order.cinema.name} (${order.cinema.city})`
        : order.snapshot?.cinemaName || 'Chi nhánh khác';
      const cinemaEntry = cinemaMap.get(cId) || {
        key: cId,
        label: cLabel,
        revenue: 0,
        orders: 0,
        tickets: 0,
      };
      cinemaEntry.revenue += amount;
      cinemaEntry.orders += 1;
      cinemaEntry.tickets += ticketCount;
      cinemaMap.set(cId, cinemaEntry);
    }

    const withShare = (rows) =>
      rows.map((row) => ({
        ...row,
        sharePercent: received > 0 ? Math.round((row.revenue / received) * 100) : 0,
      }));

    const byDay = withShare(
      [...dayMap.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, 14),
    );
    const byMonth = withShare(
      [...monthMap.values()].sort((a, b) => b.key.localeCompare(a.key)).slice(0, 12),
    );
    const byMovie = withShare([...movieMap.values()].sort((a, b) => b.revenue - a.revenue));
    const byCinema = withShare([...cinemaMap.values()].sort((a, b) => b.revenue - a.revenue));

    const avgTicketPrice = totalTickets > 0 ? Math.round(received / totalTickets) : 0;
    const avgOrderValue =
      confirmedOrders.length > 0 ? Math.round(received / confirmedOrders.length) : 0;

    res.json({
      data: {
        orders: confirmedOrders.length,
        confirmed: confirmedOrders.length,
        totalTickets,
        received,
        avgTicketPrice,
        avgOrderValue,
        todayRevenue,
        todayOrders,
        monthRevenue,
        monthOrders,
        byDay,
        byMonth,
        byMovie,
        byCinema,
      },
    });
  });

  router.get('/admin/orders', async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);
    const searchKeyword = String(req.query.q || '').trim();
    const city = String(req.query.city || '').trim();
    const ward = String(req.query.ward || '').trim();
    const cinemaId = String(req.query.cinemaId || '').trim();
    const movieIdFilter = String(req.query.movieId || '').trim();
    const period = String(req.query.period || 'all').trim();

    // Admin chỉ xem các đơn vé đã thanh toán thành công
    const whereCondition = {
      status: 'CONFIRMED',
    };

    if (cinemaId) {
      whereCondition.cinemaId = cinemaId;
    } else if (city || ward) {
      whereCondition.cinema = {
        ...(city ? { city } : {}),
        ...(ward ? { ward } : {}),
      };
    }

    if (movieIdFilter) {
      whereCondition.showtime = { movieId: movieIdFilter };
    }

    if (period && period !== 'all') {
      const todayParts = toVnParts(new Date());
      const [curYear, curMonth] = todayParts.monthKey.split('-').map(Number);
      const startOfToday = new Date(`${todayParts.dayKey}T00:00:00+07:00`);
      const startOfThisMonth = new Date(`${todayParts.monthKey}-01T00:00:00+07:00`);
      const prevYear = curMonth === 1 ? curYear - 1 : curYear;
      const prevMonth = String(curMonth === 1 ? 12 : curMonth - 1).padStart(2, '0');
      const startOfLastMonth = new Date(`${prevYear}-${prevMonth}-01T00:00:00+07:00`);

      if (period === 'today') {
        whereCondition.createdAt = { gte: startOfToday };
      } else if (period === '7d') {
        whereCondition.createdAt = {
          gte: new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000),
        };
      } else if (period === 'this_month') {
        whereCondition.createdAt = { gte: startOfThisMonth };
      } else if (period === 'last_month') {
        whereCondition.createdAt = { gte: startOfLastMonth, lt: startOfThisMonth };
      }
    }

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
