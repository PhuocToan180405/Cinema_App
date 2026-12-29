import { Router } from 'express';
import { z } from 'zod';
import { showtimeSchema } from '@cinema/contracts/catalog.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

const uuidSchema = z.string().uuid('Mã suất chiếu không hợp lệ.');

// Kiểm tra phòng chiếu có bị trùng giờ chiếu hoặc 15 phút dọn phòng với suất khác không
async function ensureRoomAvailable(
  prisma,
  auditoriumId,
  startsAt,
  cleaningUntil,
  excludeId = null,
) {
  const overlapping = await prisma.showtime.findFirst({
    where: {
      auditoriumId,
      status: { not: 'CANCELLED' },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      startsAt: { lt: cleaningUntil },
      cleaningUntil: { gt: startsAt },
    },
  });

  if (overlapping) {
    throw new ApiError(
      409,
      'SCHEDULE_OVERLAP',
      'Phòng đã có suất chiếu trùng giờ hoặc trong 15 phút dọn phòng. Hãy chọn giờ khác.',
    );
  }
}

// Chuẩn hóa dữ liệu suất chiếu trả về cho trang quản trị
function formatAdminShowtime(showtime) {
  return {
    id: showtime.id,
    movieId: showtime.movieId,
    title: showtime.movie.title,
    posterPath: showtime.movie.posterPath,
    cinemaId: showtime.auditorium.cinemaId,
    cinemaName: showtime.auditorium.cinema.name,
    auditoriumId: showtime.auditoriumId,
    auditoriumName: showtime.auditorium.name,
    startsAt: showtime.startsAt,
    endsAt: showtime.endsAt,
    format: showtime.format,
    price: showtime.standardPrice,
    couplePrice: showtime.vipPrice,
    status: showtime.status,
    seatCount: showtime.showtimeSeats.length,
    soldCount: showtime.showtimeSeats.filter((seat) => seat.status === 'SOLD').length,
  };
}

// Quản lý lịch chiếu phim và giá vé
export function createAdminShowtimeRoutes(prisma, { notifySeatsChanged }) {
  const router = Router();

  router.get('/admin/showtimes', async (req, res) => {
    const cinemaId = req.query.cinemaId ? validate(uuidSchema, req.query.cinemaId) : undefined;
    const movieId = req.query.movieId ? validate(uuidSchema, req.query.movieId) : undefined;
    const city = String(req.query.city || '').trim();
    const ward = String(req.query.ward || '').trim();
    const dateFilter = String(req.query.date || '').trim();

    const whereCondition = {};
    if (cinemaId) {
      whereCondition.auditorium = { cinemaId };
    } else if (city || ward) {
      whereCondition.auditorium = {
        cinema: {
          ...(city ? { city } : {}),
          ...(ward ? { ward } : {}),
        },
      };
    }
    if (movieId) {
      whereCondition.movieId = movieId;
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      const startOfDay = new Date(`${dateFilter}T00:00:00+07:00`);
      const endOfDay = new Date(`${dateFilter}T23:59:59+07:00`);
      whereCondition.startsAt = { gte: startOfDay, lte: endOfDay };
    } else {
      const todayKey = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      whereCondition.startsAt = { gte: new Date(`${todayKey}T00:00:00+07:00`) };
    }

    const showtimes = await prisma.showtime.findMany({
      where: whereCondition,
      include: {
        movie: true,
        auditorium: { include: { cinema: true } },
        showtimeSeats: { select: { status: true } },
      },
      orderBy: { startsAt: 'asc' },
      take: 500,
    });

    res.json({ data: showtimes.map(formatAdminShowtime) });
  });

  router.get('/admin/showtimes/:id', async (req, res) => {
    const showtimeId = validate(uuidSchema, req.params.id);
    const showtime = await prisma.showtime.findUnique({
      where: { id: showtimeId },
      include: {
        movie: true,
        auditorium: { include: { cinema: true } },
        showtimeSeats: { select: { status: true } },
      },
    });

    if (!showtime) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy suất chiếu.');
    }

    res.json({ data: formatAdminShowtime(showtime) });
  });

  router.post('/admin/showtimes', async (req, res) => {
    const input = validate(showtimeSchema, req.body);

    const movie = await prisma.movie.findUnique({ where: { id: input.movieId } });
    if (!movie) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phim.');
    }

    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(startsAt.getTime() + movie.durationMinutes * 60 * 1000);
    const cleaningUntil = new Date(endsAt.getTime() + 15 * 60 * 1000);

    if (input.status !== 'CANCELLED') {
      await ensureRoomAvailable(prisma, input.auditoriumId, startsAt, cleaningUntil);
    }

    const createdShowtime = await prisma.$transaction(async (tx) => {
      const couplePrice = input.couplePrice || input.price * 2;
      const showtime = await tx.showtime.create({
        data: {
          movieId: input.movieId,
          auditoriumId: input.auditoriumId,
          startsAt,
          endsAt,
          cleaningUntil,
          format: input.format,
          standardPrice: input.price,
          vipPrice: couplePrice,
          status: input.status,
        },
      });

      const roomSeats = await tx.seat.findMany({ where: { auditoriumId: input.auditoriumId } });
      await tx.showtimeSeat.createMany({
        data: roomSeats.map((seat) => ({
          showtimeId: showtime.id,
          seatId: seat.id,
          price: seat.type === 'COUPLE' ? couplePrice : input.price,
          status: 'AVAILABLE',
        })),
      });

      return showtime;
    });

    notifySeatsChanged(createdShowtime.id);
    res.status(201).json({ data: createdShowtime });
  });

  router.patch('/admin/showtimes/:id', async (req, res) => {
    const showtimeId = validate(uuidSchema, req.params.id);
    const existing = await prisma.showtime.findUnique({
      where: { id: showtimeId },
      include: { movie: true },
    });

    if (!existing) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy suất chiếu.');
    }

    const mergedInput = validate(showtimeSchema, {
      movieId: existing.movieId,
      auditoriumId: existing.auditoriumId,
      startsAt: existing.startsAt.toISOString(),
      format: existing.format,
      price: existing.standardPrice,
      couplePrice: existing.vipPrice,
      status: existing.status,
      ...req.body,
    });

    const couplePrice = mergedInput.couplePrice || mergedInput.price * 2;
    const movie = await prisma.movie.findUnique({ where: { id: mergedInput.movieId } });
    const startsAt = new Date(mergedInput.startsAt);
    const endsAt = new Date(startsAt.getTime() + movie.durationMinutes * 60 * 1000);
    const cleaningUntil = new Date(endsAt.getTime() + 15 * 60 * 1000);

    if (mergedInput.status !== 'CANCELLED') {
      await ensureRoomAvailable(
        prisma,
        mergedInput.auditoriumId,
        startsAt,
        cleaningUntil,
        showtimeId,
      );
    }

    const updated = await prisma.showtime.update({
      where: { id: showtimeId },
      data: {
        movieId: mergedInput.movieId,
        auditoriumId: mergedInput.auditoriumId,
        startsAt,
        endsAt,
        cleaningUntil,
        format: mergedInput.format,
        standardPrice: mergedInput.price,
        vipPrice: couplePrice,
        status: mergedInput.status,
      },
    });

    await prisma.showtimeSeat.updateMany({
      where: { showtimeId, seat: { type: { not: 'COUPLE' } } },
      data: { price: mergedInput.price },
    });
    await prisma.showtimeSeat.updateMany({
      where: { showtimeId, seat: { type: 'COUPLE' } },
      data: { price: couplePrice },
    });

    // Nếu admin hủy suất chiếu thì hủy các vé chưa sử dụng và mở lại ghế
    if (mergedInput.status === 'CANCELLED') {
      await prisma.$transaction([
        prisma.ticket.updateMany({
          where: { showtimeId, status: 'VALID' },
          data: { status: 'VOID' },
        }),
        prisma.order.updateMany({
          where: { showtimeId, status: { in: ['PENDING_PAYMENT', 'CONFIRMED'] } },
          data: { status: 'CANCELLED', updatedAt: new Date() },
        }),
        prisma.showtimeSeat.updateMany({
          where: { showtimeId },
          data: { status: 'AVAILABLE', orderId: null },
        }),
      ]);
    }

    notifySeatsChanged(showtimeId);
    res.json({ data: updated });
  });

  return router;
}
