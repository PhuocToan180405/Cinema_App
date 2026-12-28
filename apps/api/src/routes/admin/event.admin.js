import { Router } from 'express';
import { z } from 'zod';
import { eventSchema } from '@cinema/contracts/catalog.js';
import { validate } from '../../middleware/errorHandler.js';

const uuidSchema = z.string().uuid('Mã sự kiện không hợp lệ.');

// Quản lý Banner sự kiện & ưu đãi hiển thị trên Trang chủ
export function createAdminEventRoutes(prisma) {
  const router = Router();

  router.get('/admin/events', async (_req, res) => {
    const events = await prisma.cinemaEvent.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: events });
  });

  router.post('/admin/events', async (req, res) => {
    const input = validate(eventSchema, req.body);
    const createdEvent = await prisma.cinemaEvent.create({
      data: {
        title: input.title,
        description: input.description,
        imagePath: input.imagePath,
        isActive: input.isActive,
      },
    });
    res.status(201).json({ data: createdEvent });
  });

  router.patch('/admin/events/:id', async (req, res) => {
    const eventId = validate(uuidSchema, req.params.id);
    const input = validate(eventSchema, req.body);
    const updatedEvent = await prisma.cinemaEvent.update({
      where: { id: eventId },
      data: {
        title: input.title,
        description: input.description,
        imagePath: input.imagePath,
        isActive: input.isActive,
      },
    });
    res.json({ data: updatedEvent });
  });

  router.delete('/admin/events/:id', async (req, res) => {
    const eventId = validate(uuidSchema, req.params.id);
    await prisma.cinemaEvent.delete({ where: { id: eventId } });
    res.status(204).end();
  });

  return router;
}
