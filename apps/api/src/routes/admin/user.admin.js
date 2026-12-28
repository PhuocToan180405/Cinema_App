import { Router } from 'express';
import { z } from 'zod';
import { accountUpdateSchema } from '@cinema/contracts';
import { formatPublicUser } from '../../database.js';
import { ApiError, validate } from '../../middleware/errorHandler.js';

const uuidSchema = z.string().uuid('Mã tài khoản không hợp lệ.');

// Quản lý danh sách tài khoản, khóa/mở khóa và phân quyền
export function createAdminUserRoutes(prisma) {
  const router = Router();

  router.get('/admin/users', async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ data: users.map(formatPublicUser) });
  });

  router.patch('/admin/users/:id', async (req, res) => {
    const targetUserId = validate(uuidSchema, req.params.id);
    const input = validate(accountUpdateSchema, req.body);

    if (targetUserId === req.auth.user.id) {
      throw new ApiError(400, 'SELF_CHANGE_NOT_ALLOWED', 'Không thể tự khóa hoặc đổi quyền của chính mình.');
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        isActive: input.isActive,
        roles: input.roles.join(','),
        // Nếu tài khoản bị khóa thì xóa token đăng nhập hiện tại
        ...(!input.isActive ? { accessTokenHash: null, tokenExpiresAt: null } : {}),
        updatedAt: new Date(),
      },
    });

    res.json({ data: formatPublicUser(updatedUser) });
  });

  return router;
}
