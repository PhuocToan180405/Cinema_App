import { Platform } from 'react-native';

// Xác định địa chỉ backend API phù hợp cho web localhost hoặc điện thoại LAN
function resolveApiUrl() {
  // Khi xem nhanh trên trình duyệt máy tính (localhost:8081), gọi thẳng localhost:3000
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    return 'http://localhost:3000';
  }
  return (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export const API_URL = resolveApiUrl();

// Hàm gọi API chung lên backend Express
export async function apiRequest(path, { token, body, method = 'GET' } = {}) {
  let response;

  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  try {
    response = await fetch(API_URL + '/api/v1' + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Không kết nối được tới máy chủ. Kiểm tra lại backend hoặc Wi-Fi.');
  }

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Có lỗi xảy ra khi gọi máy chủ.');
    error.status = response.status;
    error.code = payload?.error?.code;
    error.details = payload?.error?.details;
    throw error;
  }

  return payload?.data;
}
