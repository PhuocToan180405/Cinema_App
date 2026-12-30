import { Router } from 'express';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import { createAdminMovieRoutes } from './movie.admin.js';
import { createAdminCinemaRoutes } from './cinema.admin.js';
import { createAdminAuditoriumRoutes } from './auditorium.admin.js';
import { createAdminShowtimeRoutes } from './showtime.admin.js';
import { createAdminRevenueRoutes } from './revenue.admin.js';
import { createAdminOrderRoutes } from './order.admin.js';
import { createAdminUserRoutes } from './user.admin.js';
import { createAdminEventRoutes } from './event.admin.js';

// Gom toàn bộ các route quản trị dưới quyền ADMIN
export function createAdminRoutes(prisma, { uploadDir, config, notifySeatsChanged }) {
  const router = Router();
  router.use('/admin', requireAuth(prisma), requireRoles('ADMIN'));

  router.use(createAdminMovieRoutes(prisma, { uploadDir, config }));
  router.use(createAdminCinemaRoutes(prisma));
  router.use(createAdminAuditoriumRoutes(prisma));
  router.use(createAdminShowtimeRoutes(prisma, { notifySeatsChanged }));
  router.use(createAdminRevenueRoutes(prisma, { notifySeatsChanged }));
  router.use(createAdminOrderRoutes(prisma, { notifySeatsChanged }));
  router.use(createAdminUserRoutes(prisma));
  router.use(createAdminEventRoutes(prisma));

  return router;
}
