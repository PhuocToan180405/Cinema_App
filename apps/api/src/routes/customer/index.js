import { Router } from 'express';
import { createMovieRoutes } from './movie.routes.js';
import { createOrderRoutes } from './order.routes.js';
import { createPaymentRoutes } from './payment.routes.js';
import { createAiRoutes } from './ai.routes.js';

// Gom toàn bộ các route phía Khách hàng (xem phim, đặt ghế, thanh toán, trợ lý AI)
export function createCustomerRoutes(
  prisma,
  { vnpayService, emailService, aiService, notifySeatsChanged },
) {
  const router = Router();

  router.use(createMovieRoutes(prisma, notifySeatsChanged));
  router.use(createOrderRoutes(prisma, { notifySeatsChanged }));
  router.use(createPaymentRoutes(prisma, { vnpayService, emailService, notifySeatsChanged }));
  router.use('/ai', createAiRoutes(prisma, aiService));

  return router;
}
