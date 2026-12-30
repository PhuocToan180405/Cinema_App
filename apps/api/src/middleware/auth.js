import { createHash } from 'node:crypto';
import { hasRole } from '@cinema/contracts';
import { formatPublicUser } from '../database.js';
import { ApiError } from './errorHandler.js';

// Băm access token bằng SHA-256 trước khi lưu hoặc đối chiếu trong database
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

// Kiểm tra người dùng đã đăng nhập chưa qua header Authorization: Bearer <token>
export function requireAuth(prisma, { allowUnverified = false } = {}) {
  return async (req, _res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục.');
    }

    const dbUser = await prisma.user.findFirst({
      where: {
        accessTokenHash: hashToken(token),
        tokenExpiresAt: { gt: new Date() },
      },
    });

    if (!dbUser) {
      throw new ApiError(
        401,
        'SESSION_EXPIRED',
        'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      );
    }

    if (!dbUser.isActive) {
      throw new ApiError(401, 'ACCOUNT_DISABLED', 'Tài khoản đã bị khóa hoặc không tồn tại.');
    }

    const user = formatPublicUser(dbUser);
    if (!allowUnverified && user.requiresEmailVerification) {
      throw new ApiError(
        403,
        'EMAIL_VERIFICATION_REQUIRED',
        'Vui lòng nhập mã OTP xác minh email.',
      );
    }

    req.auth = { user };
    next();
  };
}

// Kiểm tra vai trò (CUSTOMER, STAFF, ADMIN)
export function requireRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!hasRole(req.auth?.user, ...allowedRoles)) {
      throw new ApiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
    }
    next();
  };
}
