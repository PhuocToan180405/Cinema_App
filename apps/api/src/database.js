import { PrismaClient } from '@prisma/client';

// Tạo PrismaClient để thao tác trực tiếp với MySQL
export function createDatabase(databaseUrl) {
  return new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });
}

// Chuyển chuỗi roles ("CUSTOMER,ADMIN") trong bảng users thành mảng ["CUSTOMER", "ADMIN"]
export function parseRoles(rolesText) {
  return String(rolesText || 'CUSTOMER')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

// Chuyển đổi thông tin user từ DB sang dạng an toàn trả về cho App
export function formatPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isActive: user.isActive,
    emailVerifiedAt: user.emailVerifiedAt,
    requiresEmailVerification: !user.emailVerifiedAt,
    roles: parseRoles(user.roles),
  };
}

// Tìm người dùng theo ID và trả về thông tin công khai (đã ẩn mật khẩu/token)
export async function getPublicUser(prisma, userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return formatPublicUser(user);
}
