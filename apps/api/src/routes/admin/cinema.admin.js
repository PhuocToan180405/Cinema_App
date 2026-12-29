import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { cinemaSchema, roomSchema } from '@cinema/contracts/catalog.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

const uuidSchema = z.string().uuid('Mã định danh không hợp lệ.');

// Tính thông tin sơ đồ ghế (số hàng, số cột, có hàng ghế đôi cuối rạp không)
function summarizeRoomLayout(seats) {
  const rowLabels = [...new Set(seats.map((seat) => seat.rowLabel))].sort();
  const hasCoupleRow = seats.some((seat) => seat.type === 'COUPLE');
  const standardSeats = seats.filter((seat) => seat.type !== 'COUPLE');
  const maxSeatNumber = standardSeats.reduce((max, seat) => Math.max(max, seat.seatNumber), 0);

  return {
    rowCount: rowLabels.length,
    columnCount: maxSeatNumber,
    hasCoupleRow,
  };
}

// Tạo danh sách ghế cho phòng chiếu (nếu bật ghế đôi thì hàng cuối gồm các ghế đôi rộng gấp đôi)
async function buildRoomSeats(tx, auditoriumId, { rowCount, columnCount, hasCoupleRow }) {
  await tx.seat.deleteMany({ where: { auditoriumId } });

  const seatsToCreate = [];
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
    const rowLabel = String.fromCharCode(65 + rowIndex);
    const isCoupleRow = Boolean(hasCoupleRow) && rowIndex === rowCount - 1;

    if (isCoupleRow) {
      const coupleCount = Math.floor(columnCount / 2);
      for (let coupleNumber = 1; coupleNumber <= coupleCount; coupleNumber++) {
        seatsToCreate.push({
          auditoriumId,
          rowLabel,
          seatNumber: coupleNumber,
          type: 'COUPLE',
        });
      }
    } else {
      for (let seatNumber = 1; seatNumber <= columnCount; seatNumber++) {
        seatsToCreate.push({
          auditoriumId,
          rowLabel,
          seatNumber,
          type: 'STANDARD',
        });
      }
    }
  }

  await tx.seat.createMany({ data: seatsToCreate });
}

// Quản lý danh sách rạp và phòng chiếu (gồm cấu hình sơ đồ ghế & hàng ghế đôi)
export function createAdminCinemaRoutes(prisma) {
  const router = Router();

  router.get('/admin/cinemas', async (_req, res) => {
    const cinemas = await prisma.cinema.findMany({
      include: { _count: { select: { auditoriums: true } } },
      orderBy: { name: 'asc' },
    });

    res.json({
      data: cinemas.map((cinema) => ({
        id: cinema.id,
        slug: cinema.slug,
        name: cinema.name,
        address: cinema.address,
        ward: cinema.ward,
        city: cinema.city,
        isActive: cinema.isActive,
        rooms: cinema._count.auditoriums,
      })),
    });
  });

  router.get('/admin/cinemas/:id', async (req, res) => {
    const cinemaId = validate(uuidSchema, req.params.id);
    const cinema = await prisma.cinema.findUnique({ where: { id: cinemaId } });
    if (!cinema) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy rạp.');
    }
    res.json({ data: cinema });
  });

  router.post('/admin/cinemas', async (req, res) => {
    const input = validate(cinemaSchema, req.body);
    const cinema = await prisma.cinema.create({
      data: {
        slug: 'cinema-' + randomUUID(),
        name: input.name,
        address: input.address,
        ward: input.ward,
        city: input.city,
        isActive: input.isActive,
      },
    });
    res.status(201).json({ data: cinema });
  });

  router.patch('/admin/cinemas/:id', async (req, res) => {
    const cinemaId = validate(uuidSchema, req.params.id);
    const input = validate(cinemaSchema, req.body);
    const cinema = await prisma.cinema.update({
      where: { id: cinemaId },
      data: {
        name: input.name,
        address: input.address,
        ward: input.ward,
        city: input.city,
        isActive: input.isActive,
      },
    });
    res.json({ data: cinema });
  });

  router.get('/admin/cinemas/:id/auditoriums', async (req, res) => {
    const cinemaId = validate(uuidSchema, req.params.id);
    const rooms = await prisma.auditorium.findMany({
      where: { cinemaId },
      include: {
        seats: true,
        _count: { select: { showtimes: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({
      data: rooms.map((room) => ({
        id: room.id,
        cinemaId: room.cinemaId,
        name: room.name,
        isActive: room.isActive,
        showtimeCount: room._count.showtimes,
        ...summarizeRoomLayout(room.seats),
      })),
    });
  });

  router.get('/admin/auditoriums/:id', async (req, res) => {
    const roomId = validate(uuidSchema, req.params.id);
    const room = await prisma.auditorium.findUnique({
      where: { id: roomId },
      include: {
        seats: true,
        _count: { select: { showtimes: true } },
      },
    });

    if (!room) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phòng chiếu.');
    }

    res.json({
      data: {
        id: room.id,
        cinemaId: room.cinemaId,
        name: room.name,
        isActive: room.isActive,
        showtimeCount: room._count.showtimes,
        ...summarizeRoomLayout(room.seats),
      },
    });
  });

  router.post('/admin/cinemas/:id/auditoriums', async (req, res) => {
    const cinemaId = validate(uuidSchema, req.params.id);
    const input = validate(roomSchema, req.body);

    const createdRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.auditorium.create({
        data: {
          cinemaId,
          name: input.name,
          isActive: input.isActive,
        },
      });
      await buildRoomSeats(tx, room.id, input);
      return room;
    });

    res.status(201).json({ data: createdRoom });
  });

  router.patch('/admin/auditoriums/:id', async (req, res) => {
    const roomId = validate(uuidSchema, req.params.id);
    const input = validate(roomSchema, req.body);

    const room = await prisma.auditorium.findUnique({
      where: { id: roomId },
      include: {
        seats: true,
        _count: { select: { showtimes: true } },
      },
    });

    if (!room) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phòng chiếu.');
    }

    const oldLayout = summarizeRoomLayout(room.seats);
    const layoutChanged =
      oldLayout.rowCount !== input.rowCount ||
      oldLayout.columnCount !== input.columnCount ||
      oldLayout.hasCoupleRow !== input.hasCoupleRow;

    if (layoutChanged && room._count.showtimes > 0) {
      throw new ApiError(
        409,
        'LAYOUT_IN_USE',
        'Phòng đã có lịch chiếu nên không đổi sơ đồ ghế. Hãy tạo phòng mới nếu cần sơ đồ khác.',
      );
    }

    const updatedRoom = await prisma.$transaction(async (tx) => {
      const saved = await tx.auditorium.update({
        where: { id: roomId },
        data: { name: input.name, isActive: input.isActive },
      });
      if (layoutChanged) {
        await buildRoomSeats(tx, roomId, input);
      }
      return saved;
    });

    res.json({ data: updatedRoom });
  });

  return router;
}
