import { z } from 'zod';

export const holdSeatsSchema = z.object({
  showtimeId: z.coerce
    .number({ message: 'Suất chiếu không hợp lệ.' })
    .int('Suất chiếu không hợp lệ.')
    .positive('Suất chiếu không hợp lệ.'),
  seatIds: z
    .array(z.coerce.number().int().positive('Mã ghế không hợp lệ.'))
    .min(1, 'Hãy chọn ít nhất 1 ghế.')
    .max(8, 'Tối đa 8 ghế mỗi đơn.')
    .refine((ids) => new Set(ids).size === ids.length, 'Không được chọn trùng ghế.'),
});

export const scanTicketSchema = z.object({
  code: z.string().trim().min(4, 'Vui lòng nhập mã vé hợp lệ.').max(200),
});
