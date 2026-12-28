import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// Đọc file .env ở thư mục gốc của dự án
dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

export function readConfig(env = process.env) {
  if (!env.DATABASE_URL) {
    throw new Error('Thiếu biến DATABASE_URL trong file .env.');
  }

  return {
    DATABASE_URL: env.DATABASE_URL,
    PORT: Number(env.PORT || 3000),
    HOST: env.HOST || '127.0.0.1',
    NODE_ENV: env.NODE_ENV || 'development',
    CORS_ORIGINS: env.CORS_ORIGINS || 'http://localhost:8081,http://127.0.0.1:8081',
    PUBLIC_API_URL: (env.PUBLIC_API_URL || `http://localhost:${env.PORT || 3000}`).replace(
      /\/$/,
      '',
    ),

    // Lưu ảnh poster & banner (nếu điền đủ 3 khóa Cloudinary sẽ tự đẩy lên Cloudinary, không thì lưu ở máy)
    MEDIA_UPLOAD_DIR: env.MEDIA_UPLOAD_DIR || '',
    CLOUDINARY_CLOUD_NAME: (env.CLOUDINARY_CLOUD_NAME || '').trim(),
    CLOUDINARY_API_KEY: (env.CLOUDINARY_API_KEY || '').trim(),
    CLOUDINARY_API_SECRET: (env.CLOUDINARY_API_SECRET || '').trim(),

    // Thanh toán VNPAY Sandbox
    PAYMENT_PROVIDER: env.PAYMENT_PROVIDER || 'vnpay',
    VNPAY_TMN_CODE: (env.VNPAY_TMN_CODE || '').trim(),
    VNPAY_HASH_SECRET: (env.VNPAY_HASH_SECRET || '').trim(),

    // Trợ lý AI (Groq hoặc OpenAI)
    AI_PROVIDER: env.AI_PROVIDER || 'disabled',
    GROQ_API_KEY: (env.GROQ_API_KEY || '').trim(),
    GROQ_MODEL: (env.GROQ_MODEL || 'openai/gpt-oss-20b').trim(),
    OPENAI_API_KEY: (env.OPENAI_API_KEY || '').trim(),
    OPENAI_MODEL: (env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    AI_TIMEOUT_MS: Number(env.AI_TIMEOUT_MS || 45000),

    // Gửi email OTP qua SMTP (nếu chưa cấu hình sẽ in mã OTP ra console để tiện demo)
    EMAIL_PROVIDER: env.EMAIL_PROVIDER || 'disabled',
    SMTP_HOST: (env.SMTP_HOST || '').trim(),
    SMTP_PORT: Number(env.SMTP_PORT || 587),
    SMTP_USER: (env.SMTP_USER || '').trim(),
    SMTP_PASSWORD: (env.SMTP_PASSWORD || '').replace(/\s/g, ''),
    SMTP_FROM: (env.SMTP_FROM || '').trim(),
  };
}
