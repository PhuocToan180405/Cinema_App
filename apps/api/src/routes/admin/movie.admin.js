import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { movieSchema } from '@cinema/contracts/catalog.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';
import { savePosterImage } from '../../services/uploadService.js';

const uuidSchema = z.string().uuid('Mã phim không hợp lệ.');

// Quản lý phim và tải ảnh poster/banner lên Cloudinary
export function createAdminMovieRoutes(prisma, { uploadDir, config }) {
  const router = Router();

  router.post('/admin/posters', async (req, res) => {
    const result = await savePosterImage(req.body?.base64, { uploadDir, config });
    res.status(201).json({ data: result });
  });

  router.get('/admin/movies', async (req, res) => {
    const searchKeyword = String(req.query.q || '').trim();
    const whereCondition = searchKeyword
      ? {
          OR: [{ title: { contains: searchKeyword } }, { genre: { contains: searchKeyword } }],
        }
      : {};

    const movies = await prisma.movie.findMany({
      where: whereCondition,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ data: movies });
  });

  router.get('/admin/movies/:id', async (req, res) => {
    const movieId = validate(uuidSchema, req.params.id);
    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phim.');
    }
    res.json({ data: movie });
  });

  router.post('/admin/movies', async (req, res) => {
    const input = validate(movieSchema, req.body);
    const movie = await prisma.movie.create({
      data: {
        slug: 'movie-' + randomUUID(),
        title: input.title,
        description: input.description,
        genre: input.genre,
        director: input.director,
        cast: input.cast,
        durationMinutes: input.durationMinutes,
        ageRating: input.ageRating,
        posterPath: input.posterPath,
        trailerUrl: input.trailerUrl || null,
        status: input.status,
        tagline: input.tagline,
        displayOrder: input.displayOrder,
      },
    });
    res.status(201).json({ data: movie });
  });

  router.patch('/admin/movies/:id', async (req, res) => {
    const movieId = validate(uuidSchema, req.params.id);
    const existing = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!existing) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phim.');
    }

    // Cho phép cập nhật một phần (ví dụ chỉ đổi trạng thái ẩn/hiện)
    const mergedInput = validate(movieSchema, {
      title: existing.title,
      description: existing.description,
      genre: existing.genre,
      director: existing.director,
      cast: existing.cast,
      durationMinutes: existing.durationMinutes,
      ageRating: existing.ageRating,
      posterPath: existing.posterPath,
      trailerUrl: existing.trailerUrl,
      status: existing.status,
      tagline: existing.tagline,
      displayOrder: existing.displayOrder,
      ...req.body,
    });

    const updated = await prisma.movie.update({
      where: { id: movieId },
      data: {
        title: mergedInput.title,
        description: mergedInput.description,
        genre: mergedInput.genre,
        director: mergedInput.director,
        cast: mergedInput.cast,
        durationMinutes: mergedInput.durationMinutes,
        ageRating: mergedInput.ageRating,
        posterPath: mergedInput.posterPath,
        trailerUrl: mergedInput.trailerUrl || null,
        status: mergedInput.status,
        tagline: mergedInput.tagline,
        displayOrder: mergedInput.displayOrder,
      },
    });

    res.json({ data: updated });
  });

  return router;
}
