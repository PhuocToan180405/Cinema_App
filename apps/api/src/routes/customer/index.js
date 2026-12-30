import { Router } from 'express';
import { createMovieRoutes } from './movie.routes.js';
import { createCinemaRoutes } from './cinema.routes.js';
import { createShowtimeRoutes } from './showtime.routes.js';
import { createEventRoutes } from './event.routes.js';
import { createOrderRoutes } from './order.routes.js';
import { createPaymentRoutes } from './payment.routes.js';
import { createAiRoutes } from './ai.routes.js';

// Gom toàn bộ các route phía Khách hàng (phim, rạp, suất chiếu, sự kiện, đơn vé, thanh toán, AI)
export function createCustomerRoutes(
  prisma,
  { vnpayService, emailService, aiService, notifySeatsChanged },
) {
  const router = Router();

  router.use(createMovieRoutes(prisma));
  router.use(createCinemaRoutes(prisma));
  router.use(createShowtimeRoutes(prisma, notifySeatsChanged));
  router.use(createEventRoutes(prisma));
  router.use(createOrderRoutes(prisma, { notifySeatsChanged }));
  router.use(createPaymentRoutes(prisma, { vnpayService, emailService, notifySeatsChanged }));
  router.use('/ai', createAiRoutes(prisma, aiService));

  return router;
}
