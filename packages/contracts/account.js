import { z } from 'zod';
import { emailSchema } from './index.js';

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Mã xác minh OTP gồm 6 chữ số.');

export const emailRequestSchema = z.object({
  email: emailSchema,
});

export const emailVerifySchema = z.object({
  code: otpCodeSchema,
});

export const passwordResetSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
  password: z.string().min(6, 'Mật khẩu mới cần ít nhất 6 ký tự.').max(128),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.').max(128),
  password: z.string().min(6, 'Mật khẩu mới cần ít nhất 6 ký tự.').max(128),
});
