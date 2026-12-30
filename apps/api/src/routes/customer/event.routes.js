import { Router } from 'express';

// Danh sách banner sự kiện & ưu đãi đang hiển thị trên Trang chủ
export function createEventRoutes(prisma) {
  const router = Router();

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
