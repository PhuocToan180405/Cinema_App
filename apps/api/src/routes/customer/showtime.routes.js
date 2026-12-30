import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { ApiError } from '../../middleware/errorHandler.js';
import { expireOverdueOrders } from '../../services/bookingService.js';

// Các route xem lịch chiếu và sơ đồ ghế dành cho Khách hàng
export function createShowtimeRoutes(prisma, notifySeatsChanged) {
  const router = Router();
  const requireVerifiedUser = requireAuth(prisma);

  // Danh sách suất chiếu đang mở bán (sắp tới)
  router.get('/showtimes', async (req, res) => {
    const movieId = req.query.movieId ? Number(req.query.movieId) : undefined;
    const cinemaId = req.query.cinemaId ? Number(req.query.cinemaId) : undefined;
    const showtimeId = req.query.showtimeId ? Number(req.query.showtimeId) : undefined;

    const cinemaCondition = { isActive: true };
    if (cinemaId) {
      cinemaCondition.id = cinemaId;
    }

    const showtimes = await prisma.showtime.findMany({
      where: {
        id: showtimeId,
        movieId,
        status: 'ON_SALE',
        startsAt: { gt: new Date() },
        movie: { status: 'SHOWING' },
        auditorium: {
          isActive: true,
          cinema: cinemaCondition,
        },
      },
      include: {
        auditorium: {
          include: { cinema: true },
        },
      },
      orderBy: { startsAt: 'asc' },
    });

    const formatted = showtimes.map((showtime) => ({
      id: showtime.id,
      movieId: showtime.movieId,
      auditoriumId: showtime.auditoriumId,
      auditoriumName: showtime.auditorium.name,
      cinemaId: showtime.auditorium.cinema.id,
      cinemaName: showtime.auditorium.cinema.name,
      startsAt: showtime.startsAt,
      endsAt: showtime.endsAt,
      format: showtime.format,
      price: showtime.standardPrice,
      couplePrice: showtime.couplePrice,
      status: showtime.status,
    }));

    res.json({ data: formatted });
  });

  // Sơ đồ ghế của 1 suất chiếu
  router.get('/showtimes/:id/seats', requireVerifiedUser, async (req, res) => {
    const showtimeId = Number(req.params.id);

    // Giải phóng các đơn giữ ghế đã quá hạn trước khi trả sơ đồ
    await expireOverdueOrders(prisma, notifySeatsChanged);

    const showtime = await prisma.showtime.findUnique({
      where: { id: showtimeId },
      include: {
        movie: true,
        auditorium: {
          include: { cinema: true },
        },
      },
    });

    if (!showtime || showtime.status !== 'ON_SALE') {
      throw new ApiError(404, 'SHOWTIME_UNAVAILABLE', 'Suất chiếu không còn mở bán.');
    }

    const showtimeSeats = await prisma.showtimeSeat.findMany({
      where: { showtimeId },
      include: {
        seat: true,
        order: { select: { id: true, userId: true } },
      },
      orderBy: [{ seat: { rowLabel: 'asc' } }, { seat: { seatNumber: 'asc' } }],
    });

    const seats = showtimeSeats.map((item) => ({
      id: item.seatId,
      row: item.seat.rowLabel,
      number: item.seat.seatNumber,
      type: item.seat.type,
      price: item.price,
      status: item.status,
      myOrderId:
        item.status === 'HELD' && item.order?.userId === req.auth.user.id ? item.order.id : null,
    }));

    res.json({
      data: {
        showtimeId: showtime.id,
        showtime: {
          id: showtime.id,
          movieId: showtime.movie.id,
          title: showtime.movie.title,
          posterPath: showtime.movie.posterPath,
          ageRating: showtime.movie.ageRating,
          durationMinutes: showtime.movie.durationMinutes,
          cinemaName: showtime.auditorium.cinema.name,
          auditoriumName: showtime.auditorium.name,
          format: showtime.format,
          startsAt: showtime.startsAt,
        },
        seats,
      },
    });
  });

  return router;
}
