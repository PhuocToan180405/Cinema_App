import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import { expireOverdueOrders } from '../../services/bookingService.js';

const uuidSchema = z.string().uuid('Mã định danh không hợp lệ.');

export function createMovieRoutes(prisma, notifySeatsChanged) {
  const router = Router();
  const requireVerifiedUser = requireAuth(prisma);

  // Danh sách phim công khai (tìm kiếm theo tên hoặc lọc thể loại)
  router.get('/movies', async (req, res) => {
    const searchKeyword = String(req.query.q || '').trim();
    const genreFilter = String(req.query.genre || '').trim();
    const statusFilter = String(req.query.status || '').trim();

    const whereCondition = {
      status: statusFilter ? statusFilter : { in: ['SHOWING', 'UPCOMING'] },
    };

    if (searchKeyword) {
      whereCondition.OR = [
        { title: { contains: searchKeyword } },
        { genre: { contains: searchKeyword } },
      ];
    }

    if (genreFilter && genreFilter !== 'Tất cả') {
      whereCondition.genre = { contains: genreFilter };
    }

    const movies = await prisma.movie.findMany({
      where: whereCondition,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ data: movies });
  });

  // Chi tiết 1 bộ phim
  router.get('/movies/:id', async (req, res) => {
    const movieId = validate(uuidSchema, req.params.id);
    const movie = await prisma.movie.findFirst({
      where: { id: movieId, status: { in: ['SHOWING', 'UPCOMING'] } },
    });

    if (!movie) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phim.');
    }

    res.json({ data: movie });
  });

  // Danh sách các rạp đang hoạt động
  router.get('/cinemas', async (_req, res) => {
    const cinemas = await prisma.cinema.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    res.json({ data: cinemas });
  });

  // Danh sách suất chiếu đang mở bán (sắp tới)
  router.get('/showtimes', async (req, res) => {
    const movieId = req.query.movieId ? validate(uuidSchema, req.query.movieId) : undefined;
    const cinemaId = req.query.cinemaId ? validate(uuidSchema, req.query.cinemaId) : undefined;
    const showtimeId = req.query.showtimeId ? validate(uuidSchema, req.query.showtimeId) : undefined;

    const showtimes = await prisma.showtime.findMany({
      where: {
        id: showtimeId,
        movieId,
        status: 'ON_SALE',
        startsAt: { gt: new Date() },
        movie: { status: 'SHOWING' },
        auditorium: {
          isActive: true,
          cinema: {
            isActive: true,
            ...(cinemaId ? { id: cinemaId } : {}),
          },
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
      couplePrice: showtime.vipPrice,
      status: showtime.status,
    }));

    res.json({ data: formatted });
  });

  // Sơ đồ ghế của 1 suất chiếu
  router.get('/showtimes/:id/seats', requireVerifiedUser, async (req, res) => {
    const showtimeId = validate(uuidSchema, req.params.id);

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

  // Danh sách banner sự kiện & ưu đãi đang hiển thị trên Trang chủ
  router.get('/events', async (_req, res) => {
    const events = await prisma.cinemaEvent.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ data: events });
  });

  return router;
}
