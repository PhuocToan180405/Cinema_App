import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { ApiError } from '../middleware/errorHandler.js';

export const DEFAULT_UPLOAD_DIR = fileURLToPath(
  new URL('../../../../.runtime/uploads/', import.meta.url),
);

// Đẩy ảnh lên Cloudinary và trả về link https://res.cloudinary.com/...
async function uploadToCloudinary(imageBuffer, config) {
  const folder = 'cinema';
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signatureText = `folder=${folder}&timestamp=${timestamp}${config.CLOUDINARY_API_SECRET}`;
  const signature = createHash('sha1').update(signatureText).digest('hex');

  const formData = new FormData();
  formData.append('file', new Blob([imageBuffer], { type: 'image/jpeg' }), `${randomUUID()}.jpg`);
  formData.append('folder', folder);
  formData.append('timestamp', timestamp);
  formData.append('api_key', config.CLOUDINARY_API_KEY);
  formData.append('signature', signature);

  const uploadUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.CLOUDINARY_CLOUD_NAME)}/image/upload`;
  const response = await fetch(uploadUrl, { method: 'POST', body: formData });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.secure_url) {
    console.error('Lỗi upload Cloudinary:', data);
    throw new ApiError(
      502,
      'MEDIA_UPLOAD_FAILED',
      'Không tải được ảnh lên Cloudinary. Kiểm tra lại khóa trong .env.',
    );
  }

  return { posterPath: data.secure_url };
}

// Xử lý ảnh base64: nếu đã điền đủ khóa Cloudinary thì đẩy lên Cloudinary, ngược lại lưu cục bộ
export async function savePosterImage(
  base64String,
  { uploadDir = DEFAULT_UPLOAD_DIR, config = {} } = {},
) {
  if (!base64String || typeof base64String !== 'string') {
    throw new ApiError(400, 'INVALID_IMAGE', 'Vui lòng chọn ảnh hợp lệ.');
  }

  const cleanBase64 = base64String.replace(/^data:image\/\w+;base64,/, '');
  const inputBuffer = Buffer.from(cleanBase64, 'base64');

  if (inputBuffer.length > 5 * 1024 * 1024) {
    throw new ApiError(413, 'IMAGE_TOO_LARGE', 'Ảnh tối đa 5 MB.');
  }

  let processedBuffer;
  try {
    processedBuffer = await sharp(inputBuffer)
      .rotate()
      .resize({ width: 1200, height: 1800, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new ApiError(400, 'INVALID_IMAGE', 'Không đọc được file ảnh. Hãy chọn ảnh JPG/PNG.');
  }

  const hasCloudinary = Boolean(
    config.CLOUDINARY_CLOUD_NAME && config.CLOUDINARY_API_KEY && config.CLOUDINARY_API_SECRET,
  );
  if (hasCloudinary) {
    return uploadToCloudinary(processedBuffer, config);
  }

  await mkdir(uploadDir, { recursive: true });
  const fileName = `${randomUUID()}.jpg`;
  await writeFile(path.join(uploadDir, fileName), processedBuffer);
  return { posterPath: fileName };
}
