import { z } from 'zod';

// 3 vai trò phẳng, đơn giản cho đồ án
export const ROLES = ['CUSTOMER', 'STAFF', 'ADMIN'];

export const emailSchema = z.string().trim().toLowerCase().email('Email không hợp lệ.').max(254);

export const registerSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(2, 'Tên cần ít nhất 2 ký tự.').max(80),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự.').max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').max(128),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Tên cần ít nhất 2 ký tự.').max(80),
});

export const accountUpdateSchema = z.object({
  isActive: z.boolean(),
  roles: z.array(z.enum(ROLES)).min(1, 'Cần chọn ít nhất 1 vai trò.'),
});

// Kiểm tra user có ít nhất một trong các vai trò truyền vào hay không
export function hasRole(user, ...allowedRoles) {
  if (!user || !Array.isArray(user.roles)) {
    return false;
  }
  return user.roles.some((item) => {
    const roleCode = typeof item === 'string' ? item : item.role;
    return allowedRoles.includes(roleCode);
  });
}
