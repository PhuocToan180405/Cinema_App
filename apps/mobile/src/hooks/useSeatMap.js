import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../services/api';

// Hook lấy sơ đồ ghế và lắng nghe cập nhật real-time bằng Socket.IO bản gọn nhẹ
export function useSeatMap(showtimeId) {
  const { api, token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSeats = useCallback(async () => {
    if (!showtimeId || !token) {
      return;
    }

    try {
      const result = await api('/showtimes/' + showtimeId + '/seats');
      setData(result);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [showtimeId, token, api]);

  // Tải sơ đồ ghế lần đầu và kết nối Socket.IO vào phòng của suất chiếu
  useEffect(() => {
    if (!showtimeId || !token) {
      return;
    }

    loadSeats();

    const socket = io(API_URL);
    socket.emit('join-showtime', showtimeId);

    // Khi có máy khác giữ ghế / hủy ghế / thanh toán -> tự tải lại sơ đồ ghế
    socket.on('seats-updated', () => {
      loadSeats();
    });

    return () => {
      socket.emit('leave-showtime', showtimeId);
      socket.disconnect();
    };
  }, [showtimeId, token, loadSeats]);

  return { data, loading, error, reload: loadSeats };
}
