import { Router } from 'express';
import { chatMessageSchema } from '@cinema/contracts/ai.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/errorHandler.js';

// Trợ lý AI tư vấn phim (gọi trực tiếp API AI, không cần lưu lịch sử vào database)
export function createAiRoutes(prisma, aiService) {
  const router = Router();

  // Gửi câu hỏi kèm khu vực đã chọn và nhận câu trả lời ngay
  router.post('/chat', requireAuth(prisma), async (req, res) => {
    const input = validate(chatMessageSchema, req.body);
    const reply = await aiService.askCinemaAssistant(input.history, input.text, input.city);
    res.json({ data: reply });
  });

  return router;
}
