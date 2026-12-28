export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Kiểm tra dữ liệu đầu vào bằng Zod schema
export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstMessage = result.error.issues[0]?.message || 'Dữ liệu không hợp lệ.';
    throw new ApiError(400, 'VALIDATION_ERROR', firstMessage);
  }
  return result.data;
}

// Middleware xử lý lỗi tập trung của Express
export function errorHandler(error, req, res, _next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    });
  }

  // Lỗi trùng dữ liệu duy nhất (email, tên phòng, ...)
  if (error?.code === 'P2002') {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'Dữ liệu này đã tồn tại trong hệ thống.',
      },
    });
  }

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Dữ liệu JSON không hợp lệ.' },
    });
  }

  if (error?.type === 'entity.too.large') {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Dữ liệu tải lên quá lớn.' },
    });
  }

  console.error('Lỗi API:', req.method, req.path, error);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Có lỗi xảy ra trên máy chủ. Vui lòng thử lại.' },
  });
}
