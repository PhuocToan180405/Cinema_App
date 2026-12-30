import { Router } from 'express';
import { ApiError } from '../../middleware/errorHandler.js';

// Các route xem danh sách và chi tiết phim dành cho Khách hàng
export function createMovieRoutes(prisma) {
  const router = Router();

  // Danh sách phim công khai (tìm kiếm theo tên hoặc lọc thể loại)
  router.get('/movies', async (req, res) => {
    const searchKeyword = String(req.query.q || '').trim();
    const genreFilter = String(req.query.genre || '').trim();
    const statusFilter = String(req.query.status || '').trim();

    const whereCondition = {
      status: statusFilter ? statusFilter : { in: ['SHOWING', 'UPCOMING'] },
    };

    if (searchKeyword) {
      whereCondition.OR = [
        { title: { contains: searchKeyword } },
        { genre: { contains: searchKeyword } },
      ];
    }

    if (genreFilter && genreFilter !== 'Tất cả') {
      whereCondition.genre = { contains: genreFilter };
    }

    const movies = await prisma.movie.findMany({
      where: whereCondition,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ data: movies });
  });

  // Chi tiết 1 bộ phim
  router.get('/movies/:id', async (req, res) => {
    const movieId = Number(req.params.id);
    const movie = await prisma.movie.findFirst({
      where: { id: movieId, status: { in: ['SHOWING', 'UPCOMING'] } },
    });

    if (!movie) {
      throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy phim.');
    }

    res.json({ data: movie });
  });

  return router;
}
