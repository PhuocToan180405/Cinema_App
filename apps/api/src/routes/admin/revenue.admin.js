import { Router } from 'express';
import { expireOverdueOrders } from '../../services/bookingService.js';

// Chuyển mốc thời gian sang khóa ngày (YYYY-MM-DD) và tháng (YYYY-MM) theo giờ Việt Nam
export function toVietnamDateParts(dateValue) {
  const vietnamDate = new Date(new Date(dateValue).getTime() + 7 * 60 * 60 * 1000);
  const isoString = vietnamDate.toISOString();
  return {
    dayKey: isoString.slice(0, 10),
    dayLabel: `${isoString.slice(8, 10)}/${isoString.slice(5, 7)}`,
    monthKey: isoString.slice(0, 7),
    monthLabel: `${isoString.slice(5, 7)}/${isoString.slice(0, 4)}`,
  };
}

// Xây dựng điều kiện lọc dùng chung cho thống kê doanh thu và danh sách đơn đã mua
export function buildConfirmedOrderFilter(queryParams) {
  const city = String(queryParams.city || '').trim();
  const ward = String(queryParams.ward || '').trim();
  const cinemaId = queryParams.cinemaId ? Number(queryParams.cinemaId) : undefined;
  const movieId = queryParams.movieId ? Number(queryParams.movieId) : undefined;
  const period = String(queryParams.period || 'all').trim();

  const whereCondition = { status: 'CONFIRMED' };

  if (cinemaId) {
    whereCondition.cinemaId = cinemaId;
  } else if (city || ward) {
    const cinemaFilter = {};
    if (city) cinemaFilter.city = city;
    if (ward) cinemaFilter.ward = ward;
    whereCondition.cinema = cinemaFilter;
  }

  if (movieId) {
    whereCondition.showtime = { movieId };
  }

  const todayParts = toVietnamDateParts(new Date());
  if (period && period !== 'all') {
    const [currentYear, currentMonth] = todayParts.monthKey.split('-').map(Number);
    const startOfToday = new Date(`${todayParts.dayKey}T00:00:00+07:00`);
    const startOfThisMonth = new Date(`${todayParts.monthKey}-01T00:00:00+07:00`);

    let previousYear = currentYear;
    let previousMonthNumber = currentMonth - 1;
    if (currentMonth === 1) {
      previousYear = currentYear - 1;
      previousMonthNumber = 12;
    }
    const previousMonth = String(previousMonthNumber).padStart(2, '0');
    const startOfLastMonth = new Date(`${previousYear}-${previousMonth}-01T00:00:00+07:00`);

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

  return { whereCondition, todayParts };
}

// Cộng dồn doanh thu, số đơn và số vé vào nhóm thống kê (theo ngày, tháng, phim, chi nhánh)
function addToBreakdownGroup(groupMap, key, label, amount, ticketCount) {
  const existingEntry = groupMap.get(key) || {
    key,
    label,
    revenue: 0,
    orders: 0,
    tickets: 0,
  };
  existingEntry.revenue += amount;
  existingEntry.orders += 1;
  existingEntry.tickets += ticketCount;
  groupMap.set(key, existingEntry);
}

// Thống kê doanh thu đa chiều (theo ngày, tháng, phim, chi nhánh và kỳ thống kê)
export function createAdminRevenueRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();

  router.get('/admin/order-stats', async (req, res) => {
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const { whereCondition, todayParts } = buildConfirmedOrderFilter(req.query);

    const confirmedOrders = await prisma.order.findMany({
      where: whereCondition,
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
      const dateParts = toVietnamDateParts(order.createdAt);

      received += amount;
      totalTickets += ticketCount;
      if (dateParts.dayKey === todayParts.dayKey) {
        todayRevenue += amount;
        todayOrders += 1;
      }
      if (dateParts.monthKey === todayParts.monthKey) {
        monthRevenue += amount;
        monthOrders += 1;
      }

      addToBreakdownGroup(dayMap, dateParts.dayKey, dateParts.dayLabel, amount, ticketCount);
      addToBreakdownGroup(
        monthMap,
        dateParts.monthKey,
        'Tháng ' + dateParts.monthLabel,
        amount,
        ticketCount,
      );

      const movieId = order.showtime?.movieId || 'unknown';
      const movieTitle =
        order.showtime?.movie?.title || order.snapshot?.title || 'Phim không xác định';
      addToBreakdownGroup(movieMap, movieId, movieTitle, amount, ticketCount);

      const cinemaId = order.cinema?.id || order.cinemaId || 'unknown';
      const cinemaLabel = order.cinema
        ? `${order.cinema.name} (${order.cinema.city})`
        : order.snapshot?.cinemaName || 'Chi nhánh khác';
      addToBreakdownGroup(cinemaMap, cinemaId, cinemaLabel, amount, ticketCount);
    }

    // Tính thêm phần trăm tỷ trọng doanh thu cho từng dòng thống kê
    function attachSharePercent(rows) {
      return rows.map((row) => ({
        ...row,
        sharePercent: received > 0 ? Math.round((row.revenue / received) * 100) : 0,
      }));
    }

    const byDay = attachSharePercent(
      [...dayMap.values()]
        .sort((first, second) => second.key.localeCompare(first.key))
        .slice(0, 14),
    );
    const byMonth = attachSharePercent(
      [...monthMap.values()]
        .sort((first, second) => second.key.localeCompare(first.key))
        .slice(0, 12),
    );
    const byMovie = attachSharePercent(
      [...movieMap.values()].sort((first, second) => second.revenue - first.revenue),
    );
    const byCinema = attachSharePercent(
      [...cinemaMap.values()].sort((first, second) => second.revenue - first.revenue),
    );

    const avgTicketPrice = totalTickets > 0 ? Math.round(received / totalTickets) : 0;
    const avgOrderValue =
      confirmedOrders.length > 0 ? Math.round(received / confirmedOrders.length) : 0;

    res.json({
      data: {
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

  return router;
}
