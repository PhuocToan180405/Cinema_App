import { Router } from 'express';

// Danh sách các chi nhánh rạp đang hoạt động dành cho Khách hàng
export function createCinemaRoutes(prisma) {
  const router = Router();

  router.get('/cinemas', async (_req, res) => {
    const cinemas = await prisma.cinema.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    res.json({ data: cinemas });
  });

  return router;
}
