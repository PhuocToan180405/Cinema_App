import { z } from 'zod';

export const holdSeatsSchema = z.object({
  showtimeId: z.string().uuid('Suất chiếu không hợp lệ.'),
  seatIds: z
    .array(z.string().uuid())
    .min(1, 'Hãy chọn ít nhất 1 ghế.')
    .max(8, 'Tối đa 8 ghế mỗi đơn.')
    .refine((ids) => new Set(ids).size === ids.length, 'Không được chọn trùng ghế.'),
});

export const scanTicketSchema = z.object({
  code: z.string().trim().min(4, 'Vui lòng nhập mã vé hợp lệ.').max(200),
});
