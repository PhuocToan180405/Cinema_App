import { Router } from 'express';
import { roomSchema } from '@cinema/contracts/catalog.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

// Tính thông tin sơ đồ ghế (số hàng, số cột, có hàng ghế đôi cuối rạp không)
function summarizeRoomLayout(seats) {
  const allRowLabels = seats.map((seat) => seat.rowLabel);
  const rowLabels = Array.from(new Set(allRowLabels)).sort();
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

// Quản lý phòng chiếu và sơ đồ ghế (ghế thường / ghế đôi hàng cuối) của từng rạp
export function createAdminAuditoriumRoutes(prisma) {
  const router = Router();

  router.get('/admin/cinemas/:id/auditoriums', async (req, res) => {
    const cinemaId = Number(req.params.id);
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
    const roomId = Number(req.params.id);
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
    const cinemaId = Number(req.params.id);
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
    const roomId = Number(req.params.id);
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
