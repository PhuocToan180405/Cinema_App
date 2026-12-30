import { Router } from 'express';
import { cinemaSchema } from '@cinema/contracts/catalog.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

// Quản lý danh sách các chi nhánh rạp chiếu phim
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
    const cinemaId = Number(req.params.id);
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
    const cinemaId = Number(req.params.id);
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

  return router;
}
