import { z } from 'zod';

export const chatMessageSchema = z.object({
  text: z.string().trim().min(1, 'Vui lòng nhập câu hỏi.').max(600),
  city: z.string().trim().max(80).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      }),
    )
    .max(12)
    .optional()
    .default([]),
});
