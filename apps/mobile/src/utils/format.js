import { API_URL } from '../services/api';

// Định dạng tiền VND (VD: 95.000đ)
export function formatMoney(amount) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount || 0)) + 'đ';
}

// Định dạng ngày dd/MM theo giờ Việt Nam
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
  });
}

// Định dạng giờ HH:mm theo giờ Việt Nam
export function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Lấy chuỗi YYYY-MM-DD theo giờ Việt Nam để so sánh/lọc ngày chiếu
export function getDayKey(dateInput) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(dateInput));
}

// Tạo danh sách 6 ngày liên tiếp tính từ hôm nay
export function getUpcomingDates() {
  const todayKey = getDayKey(new Date());
  const dates = [];
  for (let offset = 0; offset < 6; offset++) {
    const date = new Date(todayKey + 'T12:00:00+07:00');
    date.setUTCDate(date.getUTCDate() + offset);
    dates.push(getDayKey(date));
  }
  return dates;
}

// Tạo URL đầy đủ cho ảnh poster
export function getPosterUrl(movieOrPath) {
  const posterPath = typeof movieOrPath === 'string' ? movieOrPath : movieOrPath?.posterPath || '';
  if (!posterPath) {
    return '';
  }
  if (/^https?:\/\//i.test(posterPath)) {
    return posterPath;
  }
  return API_URL + '/media/' + encodeURIComponent(posterPath);
}
