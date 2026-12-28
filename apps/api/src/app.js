import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { setupRealtime } from './realtime.js';
import { ApiError, errorHandler } from './middleware/errorHandler.js';
import { createEmailService } from './services/emailService.js';
import { createVnpayService } from './services/vnpayService.js';
import { createAiService } from './services/aiService.js';
import { DEFAULT_UPLOAD_DIR } from './services/uploadService.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { createCustomerRoutes } from './routes/customer/index.js';
import { createCheckinRoutes } from './routes/staff/checkin.routes.js';
import { createAdminRoutes } from './routes/admin/index.js';

export function createApplication({ prisma, config }) {
  const app = express();
  const httpServer = createServer(app);

  const corsOrigins = config.CORS_ORIGINS.split(',').map((origin) => origin.trim());
  const uploadDir = config.MEDIA_UPLOAD_DIR || DEFAULT_UPLOAD_DIR;

  // Khởi tạo Socket.IO bản gọn nhẹ cho màn chọn ghế
  const { io, notifySeatsChanged } = setupRealtime(httpServer, corsOrigins);

  // Khởi tạo các dịch vụ
  const emailService = createEmailService(config);
  const vnpayService = createVnpayService(config);
  const aiService = createAiService(prisma, config);

  // Middleware cơ bản
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '8mb' }));

  // Phục vụ ảnh upload cục bộ (dự phòng khi chưa cấu hình Cloudinary)
  app.use('/media', express.static(uploadDir));

  // Kiểm tra trạng thái server & database
  app.get('/health/live', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/health/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'mysql' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  // Gắn toàn bộ các nhóm route API dưới tiền tố /api/v1 (chia rõ: dùng chung, khách hàng, nhân viên, admin)
  const apiRouter = express.Router();
  apiRouter.use(createAuthRoutes(prisma, emailService));
  apiRouter.use(
    createCustomerRoutes(prisma, { vnpayService, emailService, aiService, notifySeatsChanged }),
  );
  apiRouter.use(createCheckinRoutes(prisma));
  apiRouter.use(createAdminRoutes(prisma, { uploadDir, config, notifySeatsChanged }));

  app.use('/api/v1', apiRouter);

  // Xử lý route không tồn tại và lỗi chung
  app.use((_req, _res, next) => {
    next(new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn API.'));
  });
  app.use(errorHandler);

  async function close() {
    await new Promise((resolve) => io.close(resolve));
    if (httpServer.listening) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
  }

  return { app, server: httpServer, io, close };
}
