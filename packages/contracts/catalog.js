import { z } from 'zod';

export const movieSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tên phim.').max(100),
  description: z.string().trim().min(5, 'Mô tả phim quá ngắn.').max(2000),
  genre: z.string().trim().min(1, 'Vui lòng chọn thể loại.').max(60),
  director: z.string().trim().max(150).default(''),
  cast: z.string().trim().max(400).default(''),
  durationMinutes: z.coerce.number().int().min(30, 'Thời lượng từ 30 đến 300 phút.').max(300),
  ageRating: z.enum(['P', 'K', 'T13', 'T16', 'T18']),
  posterPath: z.string().trim().min(1, 'Vui lòng chọn poster phim.').max(1000),
  trailerUrl: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['SHOWING', 'UPCOMING', 'HIDDEN']),
  tagline: z.string().trim().max(100).default(''),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(100),
});

export const cinemaSchema = z.object({
  name: z.string().trim().min(2, 'Tên rạp cần ít nhất 2 ký tự.').max(100),
  address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ rạp.').max(200),
  ward: z.string().trim().max(120).default(''),
  city: z.string().trim().min(2, 'Vui lòng chọn tỉnh/thành.').max(80),
  isActive: z.boolean().default(true),
});

export const roomSchema = z.object({
  name: z.string().trim().min(2, 'Tên phòng cần ít nhất 2 ký tự.').max(60),
  rowCount: z.coerce.number().int().min(4, 'Số hàng từ 4 đến 12.').max(12),
  columnCount: z.coerce.number().int().min(4, 'Số cột từ 4 đến 12.').max(12),
  hasCoupleRow: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const showtimeSchema = z.object({
  movieId: z.coerce
    .number({ message: 'Vui lòng chọn phim.' })
    .int('Vui lòng chọn phim.')
    .positive('Vui lòng chọn phim.'),
  auditoriumId: z.coerce
    .number({ message: 'Vui lòng chọn phòng chiếu.' })
    .int('Vui lòng chọn phòng chiếu.')
    .positive('Vui lòng chọn phòng chiếu.'),
  startsAt: z.string().min(1, 'Vui lòng chọn ngày giờ chiếu.'),
  format: z.enum(['2D · Phụ đề', '2D · Lồng tiếng', '3D · Phụ đề', '3D · Lồng tiếng']),
  price: z.coerce.number().int().min(1000, 'Giá vé không hợp lệ.').max(2000000),
  couplePrice: z.coerce
    .number()
    .int()
    .min(1000, 'Giá ghế đôi không hợp lệ.')
    .max(4000000)
    .optional(),
  status: z.enum(['ON_SALE', 'STOPPED', 'CANCELLED']).default('ON_SALE'),
});

export const eventSchema = z.object({
  imagePath: z.string().trim().min(1, 'Vui lòng chọn ảnh banner.').max(1000),
  isActive: z.boolean().default(true),
});
