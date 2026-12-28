import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { registerSchema, loginSchema, profileSchema } from '@cinema/contracts';
import {
  emailRequestSchema,
  emailVerifySchema,
  passwordResetSchema,
  passwordChangeSchema,
} from '@cinema/contracts/account.js';
import { formatPublicUser, getPublicUser } from '../database.js';
import { hashToken, requireAuth } from '../middleware/auth.js';
import { ApiError, validate } from '../middleware/errorHandler.js';

export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword);
}

// Tạo token đăng nhập (lưu trực tiếp hash token trên bảng users, hạn 7 ngày)
async function createLoginSession(prisma, userId) {
  const accessToken = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      accessTokenHash: hashToken(accessToken),
      tokenExpiresAt: expiresAt,
    },
  });

  return {
    accessToken,
    expiresAt,
    user: formatPublicUser(updatedUser),
  };
}

export function createAuthRoutes(prisma, emailService) {
  const router = Router();
  const requireLoggedIn = requireAuth(prisma, { allowUnverified: true });

  // Đăng ký tài khoản mới + gửi mã OTP xác minh email
  router.post('/auth/register', async (req, res) => {
    const input = validate(registerSchema, req.body);

    const existingUser = await prisma.user.findUnique({ where: { email: input.email } });
    if (existingUser) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.');
    }

    const passwordHash = await hashPassword(input.password);
    const createdUser = await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        roles: 'CUSTOMER',
        emailVerificationRequired: true,
      },
    });

    // Gửi mã OTP 6 số (nếu chưa cấu hình SMTP sẽ in ra console server để test)
    await emailService.createAndSendOtp(prisma, createdUser, 'VERIFY_EMAIL');

    const sessionData = await createLoginSession(prisma, createdUser.id);
    res.status(201).json({ data: sessionData });
  });

  // Đăng nhập
  router.post('/auth/login', async (req, res) => {
    const input = validate(loginSchema, req.body);

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'ACCOUNT_DISABLED', 'Tài khoản này đang bị khóa.');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, input.password);
    if (!isPasswordValid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
    }

    const sessionData = await createLoginSession(prisma, user.id);
    res.json({ data: sessionData });
  });

  // Đăng xuất (xóa token hiện tại)
  router.post('/auth/logout', requireLoggedIn, async (req, res) => {
    await prisma.user.update({
      where: { id: req.auth.user.id },
      data: { accessTokenHash: null, tokenExpiresAt: null },
    });
    res.status(204).end();
  });

  // Lấy thông tin tài khoản hiện tại
  router.get('/me', requireLoggedIn, (req, res) => {
    res.json({ data: req.auth.user });
  });

  // Cập nhật tên hiển thị
  router.patch('/me', requireLoggedIn, async (req, res) => {
    const input = validate(profileSchema, req.body);

    await prisma.user.update({
      where: { id: req.auth.user.id },
      data: { name: input.name, updatedAt: new Date() },
    });

    const updatedUser = await getPublicUser(prisma, req.auth.user.id);
    res.json({ data: updatedUser });
  });

  // Trạng thái gửi email
  router.get('/auth/email/status', (_req, res) => {
    res.json({ data: { available: true, smtpConfigured: emailService.isConfigured } });
  });

  // Gửi lại mã OTP xác minh email
  router.post('/auth/email/request', requireLoggedIn, async (req, res) => {
    if (req.auth.user.emailVerifiedAt) {
      return res.json({ data: { message: 'Email của bạn đã được xác minh.' } });
    }

    await emailService.createAndSendOtp(prisma, req.auth.user, 'VERIFY_EMAIL');
    const note = emailService.isConfigured
      ? 'Mã OTP 6 số đã được gửi tới email của bạn.'
      : 'Mã OTP 6 số đã được tạo (xem tại console backend vì chưa bật SMTP).';

    res.json({ data: { message: note } });
  });

  // Nhập mã OTP xác minh email
  router.post('/auth/email/verify', requireLoggedIn, async (req, res) => {
    const input = validate(emailVerifySchema, req.body);

    if (!req.auth.user.emailVerifiedAt) {
      const isValid = await emailService.verifyOtp(
        prisma,
        req.auth.user.id,
        'VERIFY_EMAIL',
        input.code,
      );
      if (!isValid) {
        throw new ApiError(400, 'INVALID_OTP', 'Mã OTP không đúng hoặc đã hết hạn.');
      }

      await prisma.user.update({
        where: { id: req.auth.user.id },
        data: {
          emailVerifiedAt: new Date(),
          emailVerificationRequired: false,
          updatedAt: new Date(),
        },
      });
    }

    const updatedUser = await getPublicUser(prisma, req.auth.user.id);
    res.json({ data: updatedUser });
  });

  // Quên mật khẩu: gửi mã OTP 6 số
  router.post('/auth/password/forgot', async (req, res) => {
    const input = validate(emailRequestSchema, req.body);

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (user && user.isActive) {
      await emailService.createAndSendOtp(prisma, user, 'RESET_PASSWORD');
    }

    const note = emailService.isConfigured
      ? 'Nếu email tồn tại, mã OTP 6 số đã được gửi tới hộp thư của bạn.'
      : 'Mã OTP 6 số đã được tạo (xem tại console backend vì chưa bật SMTP).';

    res.json({ data: { message: note } });
  });

  // Đặt lại mật khẩu bằng mã OTP
  router.post('/auth/password/reset', async (req, res) => {
    const input = validate(passwordResetSchema, req.body);

    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user || !user.isActive) {
      throw new ApiError(400, 'INVALID_OTP', 'Email hoặc mã OTP không đúng.');
    }

    const isValid = await emailService.verifyOtp(prisma, user.id, 'RESET_PASSWORD', input.code);
    if (!isValid) {
      throw new ApiError(400, 'INVALID_OTP', 'Mã OTP không đúng hoặc đã hết hạn.');
    }

    const newPasswordHash = await hashPassword(input.password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        emailVerifiedAt: user.emailVerifiedAt || new Date(),
        emailVerificationRequired: false,
        accessTokenHash: null,
        tokenExpiresAt: null,
        updatedAt: new Date(),
      },
    });

    res.json({ data: { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' } });
  });

  // Đổi mật khẩu khi đã đăng nhập
  router.post('/auth/password/change', requireLoggedIn, async (req, res) => {
    const input = validate(passwordChangeSchema, req.body);

    const user = await prisma.user.findUnique({ where: { id: req.auth.user.id } });
    const isCurrentValid = await argon2.verify(user.passwordHash, input.currentPassword);
    if (!isCurrentValid) {
      throw new ApiError(400, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng.');
    }

    const newPasswordHash = await hashPassword(input.password);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        accessTokenHash: null,
        tokenExpiresAt: null,
        updatedAt: new Date(),
      },
    });

    res.json({ data: { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' } });
  });

  return router;
}
