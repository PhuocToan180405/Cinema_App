import { Server } from 'socket.io';

// Socket.IO bản đơn giản: cập nhật sơ đồ ghế theo thời gian thực khi có người đặt/hủy ghế
export function setupRealtime(httpServer, corsOrigins) {
  const io = new Server(httpServer, {
    cors: { origin: corsOrigins },
  });

  io.on('connection', (socket) => {
    // Máy khách vào màn chọn ghế của suất chiếu nào thì tham gia phòng đó
    socket.on('join-showtime', (showtimeId) => {
      if (showtimeId) {
        socket.join('showtime-' + showtimeId);
      }
    });

    socket.on('leave-showtime', (showtimeId) => {
      if (showtimeId) {
        socket.leave('showtime-' + showtimeId);
      }
    });
  });

  // Gọi hàm này mỗi khi ghế của một suất chiếu thay đổi
  function notifySeatsChanged(showtimeId) {
    if (showtimeId) {
      io.to('showtime-' + showtimeId).emit('seats-updated', { showtimeId });
    }
  }

  return { io, notifySeatsChanged };
}
