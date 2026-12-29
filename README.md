# Cinema App: Tài liệu ứng dụng đặt vé xem phim Full-Stack (Full Stack Mobile Application Documentation)

**Cinema App** là ứng dụng đặt vé xem phim đa nền tảng phát triển bằng **React Native (Expo)** cho frontend và **Node.js, Express, Prisma ORM, MySQL** cho backend, kết hợp **Socket.IO** cập nhật sơ đồ ghế theo thời gian thực. Ứng dụng hỗ trợ đầy đủ quy trình đặt vé trực tuyến cho khách hàng, soát vé QR cho nhân viên và hệ thống quản trị cho admin.

## Tính năng (Features)

### 1. Khách hàng (`CUSTOMER` — User Management & Booking)

- Xem **Phim nổi bật**, **Banner sự kiện & ưu đãi** (ảnh thiết kế sẵn 16:9), danh sách phim đang chiếu kèm thông tin **đạo diễn, diễn viên**, xem **Trailer YouTube ngay trong ứng dụng** và tìm kiếm/lọc phim theo tên, thể loại.
- Lọc và chọn chi nhánh theo **Tỉnh / Thành phố & Phường / Xã**, chỉ hiển thị ngày có suất chiếu, chọn ghế trực quan (gồm **ghế thường** và **ghế đôi hàng cuối**), đồng bộ trạng thái ghế real-time qua **Socket.IO**.
- Giữ ghế trong **7 phút**, thanh toán **VNPAY Sandbox ngay trong ứng dụng (`WebView`)** và nhận **vé điện tử kèm mã QR** (`VE-...`), quản lý tab **Sắp tới** & **Lịch sử** (chỉ lưu vé đã thanh toán).
- **Trợ lý AI** (Groq/OpenAI) tư vấn chọn phim và suất chiếu từ dữ liệu thật trong cơ sở dữ liệu.
- Đăng ký, đăng nhập, xác minh email bằng **OTP 6 chữ số** (hiệu lực 15 phút), cập nhật thông tin cá nhân, đổi/quên mật khẩu bằng OTP.

### 2. Nhân viên kiểm vé (`STAFF` — Staff Check-in Panel)

- Đăng nhập vào thẳng màn hình **Kiểm vé QR** chuyên biệt (không qua giao diện khách hàng).
- Quét mã QR vé bằng camera (`expo-camera`) hoặc nhập mã vé (`VE-...`), kiểm tra khung giờ soát vé hợp lệ (từ trước giờ chiếu 30 phút đến khi kết thúc suất), chống quét trùng lặp và xác nhận khách vào phòng chiếu.

### 3. Quản trị viên (`ADMIN` — Admin Panel)

- Đăng nhập vào thẳng khu quản trị với **5 tab chuyên biệt**: **Phim · Lịch chiếu · Doanh thu · Đơn vé · Thêm**.
- **Doanh thu** & **Đơn vé** tách riêng, chỉ thống kê đơn đã thanh toán, hỗ trợ lọc đa chiều (**Tỉnh/Thành → Phường/Xã → Chi nhánh → Bộ phim → Kỳ thống kê**), KPI thực tế và biểu đồ tỷ trọng theo _Ngày / Tháng / Phim / Chi nhánh_.
- **Lịch chiếu** hiển thị toàn bộ các ngày đang có lịch, lọc liên hoàn 6 chiều, tạo/sửa suất kèm kiểm tra trùng giờ & 15 phút dọn phòng.
- Quản lý **Phim** (thêm/sửa với dropdown thể loại, đạo diễn, diễn viên, poster Cloudinary/cục bộ, YouTube trailer), **Chi nhánh & Phòng chiếu** (chọn địa chỉ Việt Nam theo dropdown Tỉnh/Phường, phòng chuẩn 8×8 có tùy chọn ghế đôi), **Banner sự kiện 16:9** và **Phân quyền tài khoản** (`CUSTOMER`, `STAFF`, `ADMIN`).

## Công nghệ sử dụng (Technology Stack)

### Frontend Libraries (`apps/mobile`)

- React Native (`0.88.1`) & React (`19.3.0`)
- Expo (`~58.0.25`) & Expo Router (`~58.0.31`)
- Expo Camera (`expo-camera`)
- Expo Image Picker (`expo-image-picker`)
- Expo Secure Store (`expo-secure-store`)
- React Native WebView (`react-native-webview`)
- Socket.IO Client (`socket.io-client`)
- React Native SVG (`react-native-svg`)
- `@react-native-community/datetimepicker`
- React Native Web (`react-native-web`)

### Backend Libraries (`apps/api`)

- Node.js (`>=22.13.0`, ESM)
- Express (`5.1.0`)
- Prisma ORM (`6.19.3`) & MySQL
- Socket.IO (`4.8.1`)
- Argon2 (`argon2`)
- Zod (`@cinema/contracts`)
- Nodemailer (`nodemailer`)
- OpenAI SDK (`openai` — tương thích Groq và OpenAI)
- QRCode (`qrcode`) & Sharp (`sharp`)
- Cloudinary (lưu ảnh poster/banner, dự phòng lưu cục bộ tại `.runtime/uploads`)
- CORS & Dotenv

## Hướng dẫn kiểm thử (Testing Instructions)

### 1. Dành cho người dùng Android (For Android Users)

- Tải ứng dụng **Expo Go** trên điện thoại Android.
- Quét mã QR bên dưới bằng **Expo Go** (hoặc chạy `npm run dev:mobile` và quét mã QR trong terminal khi dùng cùng Wi-Fi).
- Nếu dùng **Android Emulator**, đặt `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

### 2. Dành cho người dùng iOS (For iOS Users)

- Tải ứng dụng **Expo Go** trên iPhone.
- Quét mã QR bên dưới bằng Camera hoặc **Expo Go**.

Quét mã QR bên dưới bằng thiết bị **Android** hoặc **iOS** để mở ứng dụng trong **Expo Go** (`Platforms: Android, iOS`):

![Cinema App Expo Go QR (Android & iOS)](docs/images/expo-qr.png)

> **Lưu ý (Note):** Backend hiện chạy cục bộ nên điện thoại cần kết nối cùng mạng Wi-Fi với máy chạy backend (hoặc dùng tunnel HTTPS khi test callback VNPAY Sandbox). Có thể xem nhanh giao diện web bằng lệnh `npm run web --workspace @cinema/mobile` tại `http://localhost:8081`.

## Cài đặt Backend (Backend Setup)

### Biến môi trường (Environment Variables)

Sao chép file `.env.example` thành `.env` tại thư mục gốc dự án và cấu hình các biến môi trường sau:

- `DATABASE_URL`
- `PORT`
- `HOST`
- `NODE_ENV`
- `CORS_ORIGINS`
- `PUBLIC_API_URL`
- `SEED_PASSWORD`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `PAYMENT_PROVIDER`
- `VNPAY_TMN_CODE`
- `VNPAY_HASH_SECRET`
- `AI_PROVIDER`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `EMAIL_PROVIDER`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `SMTP_FROM`

### Lưu ý (Note)

- Khi chạy backend cục bộ và kiểm thử bằng điện thoại thật, sử dụng **địa chỉ IPv4** của máy tính thay vì `localhost`. Kiểm tra IPv4 trên Windows bằng lệnh `ipconfig` trong Command Prompt / PowerShell.
- Sao chép `apps/mobile/.env.example` thành `apps/mobile/.env` và cập nhật `EXPO_PUBLIC_API_URL=http://<IPv4>:3000` (được đọc bởi `apps/mobile/src/services/api.js` và tự động gắn tiền tố `/api/v1`, đồng thời dùng cho Socket.IO trong `apps/mobile/src/hooks/useSeatMap.js`).

## Khởi chạy Frontend (Starting the Frontend)

1. Từ thư mục gốc dự án, cài đặt dependencies: `npm ci` (hoặc `npm install`).
2. Cấu hình `EXPO_PUBLIC_API_URL` trong `apps/mobile/.env`.
3. Khởi chạy ứng dụng: `npm run dev:mobile` (hoặc vào thư mục `apps/mobile` và chạy `npm start`).

## Khởi chạy Backend (Starting the Backend)

1. Từ thư mục gốc dự án, cài đặt dependencies: `npm ci` (hoặc `npm install`).
2. Cấu hình file `.env` ở thư mục gốc và bật dịch vụ **MySQL**.
3. Khởi chạy backend server: `npm run dev:api` (hoặc `npm run start:api`, server chạy tại `http://localhost:3000`).

> **Quan trọng (Important):** Đảm bảo MySQL đang chạy và các biến môi trường trong `.env` đã được thiết lập đầy đủ trước khi khởi chạy backend server.

## Tài liệu API (Postman API Documentation)

Khám phá toàn bộ tài liệu API backend qua liên kết dưới đây:

**[Postman API Documentation](https://www.postman.com/toantp-23it-131152/cinema/collection/6gkd8q9/cinema-app-api)**

Hoặc import trực tiếp bộ file Postman trong thư mục `docs/`:

- **Postman Collection:** [Cinema-App.postman_collection.json](docs/Cinema-App.postman_collection.json)
- **Postman Environment:** [Cinema-App.postman_environment.json](docs/Cinema-App.postman_environment.json)

Thiết lập biến môi trường Postman `network` thành `http://localhost:3000` (mọi API nằm dưới `{{network}}/api/v1`; khi gọi `POST /api/v1/auth/login`, script trong Collection tự động lưu `{{token}}` cho Bearer Auth).

| Nhóm                 | Endpoint chính                                                                                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health               | `GET /health/live`, `GET /health/ready`                                                                                                                                          |
| Xác thực & Tài khoản | `POST /api/v1/auth/register`, `login`, `logout`, `GET/PATCH /api/v1/me`, `POST /api/v1/auth/email/request`, `verify`, `POST /api/v1/auth/password/forgot`, `reset`, `change`     |
| Phim, Rạp & Sự kiện  | `GET /api/v1/movies`, `/movies/:id`, `/cinemas`, `/showtimes`, `/showtimes/:id/seats`, `/events`                                                                                 |
| Đơn vé & Thanh toán  | `POST /api/v1/orders/holds`, `GET /api/v1/orders`, `/orders/:id`, `POST /orders/:id/cancel`, `GET /orders/:id/tickets`, `POST /orders/:id/payment`, `GET /payments/vnpay/return` |
| Trợ lý AI            | `GET /api/v1/ai/status`, `POST /api/v1/ai/chat`                                                                                                                                  |
| Nhân viên kiểm vé    | `POST /api/v1/staff/tickets/inspect`, `POST /api/v1/staff/tickets/check-in`                                                                                                      |
| Quản trị (`ADMIN`)   | `/api/v1/admin/movies`, `/posters`, `/cinemas`, `/auditoriums/:id`, `/showtimes`, `/events`, `/orders`, `/order-stats`, `/users`                                                 |

Tài liệu này cung cấp tổng quan về ứng dụng Cinema App, các tính năng, công nghệ sử dụng và hướng dẫn cài đặt cho cả frontend lẫn backend.

## Hướng dẫn sử dụng (User Manual)

### 1. Backend

#### Cài đặt Database (MySQL — Laragon / XAMPP)

1. Khởi động dịch vụ **MySQL** trên Laragon hoặc XAMPP (mặc định: host `127.0.0.1`, cổng `3306`, username `root`, mật khẩu trống).
2. Tạo database `cinema_app` và cấu hình trong `.env`:
   ```dotenv
   DATABASE_URL=mysql://root:@127.0.0.1:3306/cinema_app
   ```
3. Đồng bộ bảng và nạp dữ liệu mẫu (7 chi nhánh tại 3 tỉnh/thành, 21 phòng chiếu có hàng ghế đôi, 10 phim, 3 banner sự kiện thiết kế sẵn, suất chiếu 4 ngày tới, 6 tài khoản và 14 đơn vé mẫu):
   ```powershell
   npm run prisma:generate
   npm run db:push
   npm run db:seed
   ```
4. Xem dữ liệu trực quan bằng **HeidiSQL / phpMyAdmin** hoặc `npm run prisma:studio`.

#### Tài khoản mẫu (Username & Password)

Mật khẩu mặc định là `123456` (có thể đổi bằng biến `SEED_PASSWORD` trong `.env` trước khi chạy `npm run db:seed`):

| Email                  | Mật khẩu | Vai trò                     |
| ---------------------- | -------- | --------------------------- |
| `customer@cinema.test` | `123456` | Khách hàng (`CUSTOMER`)     |
| `staff@cinema.test`    | `123456` | Nhân viên kiểm vé (`STAFF`) |
| `admin@cinema.test`    | `123456` | Quản trị viên (`ADMIN`)     |

#### Thẻ test VNPAY Sandbox

- **Thẻ test VNPAY Sandbox:** Ngân hàng `NCB` · Số thẻ `9704198526191432198` · Chủ thẻ `NGUYEN VAN A` · Ngày phát hành `07/15` · OTP `123456`.

### 2. Frontend

#### Khách hàng (`CUSTOMER`)

1. Đăng nhập bằng `customer@cinema.test` / `123456` hoặc đăng ký mới (nếu chưa cấu hình SMTP, mã OTP 6 chữ số sẽ in trực tiếp trên console backend).
2. Xem **Trang chủ** / **Khám phá** để chọn phim, xem thông tin đạo diễn/diễn viên, phát trailer YouTube ngay trong ứng dụng, lọc phim theo thể loại.
3. Lọc chi nhánh theo **Tỉnh / Thành phố & Phường / Xã**, chọn ngày có suất và suất chiếu → chọn ghế trống (ghế thường hoặc ghế đôi hàng cuối, đồng bộ real-time) → giữ ghế 7 phút.
4. Nhấn **Thanh toán** để mở cổng VNPAY Sandbox ngay trong app và thanh toán bằng thẻ test NCB → xem vé điện tử kèm **mã QR** tại tab **Vé của tôi** (_Sắp tới_ & _Lịch sử_).
5. Dùng tab **Trợ lý AI** để hỏi gợi ý phim/suất chiếu, hoặc vào **Tài khoản** để đổi thông tin và mật khẩu.

#### Nhân viên kiểm vé (`STAFF`)

1. Đăng nhập bằng `staff@cinema.test` / `123456` → ứng dụng tự chuyển thẳng vào màn hình **Kiểm vé QR**.
2. Quét mã QR bằng camera hoặc nhập tay mã vé (`VE-...`), kiểm tra thông tin vé hợp lệ (trong khung giờ trước giờ chiếu 30 phút đến khi kết thúc suất) và xác nhận **Vào rạp** (chặn quét trùng lần 2).

#### Quản trị viên (`ADMIN`)

1. Đăng nhập bằng `admin@cinema.test` / `123456` → ứng dụng tự chuyển thẳng vào khu quản trị với **5 tab**: **Phim · Lịch chiếu · Doanh thu · Đơn vé · Thêm**.
2. Xem thống kê **Doanh thu** (KPI & biểu đồ tỷ trọng theo _Ngày / Tháng / Phim / Chi nhánh_) và tra cứu **Đơn vé** đã thanh toán với bộ lọc đa chiều (Tỉnh/Thành, Phường/Xã, Chi nhánh, Phim, Kỳ thời gian).
3. Quản lý **Lịch chiếu** toàn hệ thống, thêm/sửa **Phim** (dropdown thể loại, đạo diễn, diễn viên, poster/trailer), **Chi nhánh & Phòng chiếu** (dropdown địa chỉ Việt Nam, phòng chuẩn 8×8), **Banner 16:9** và **Phân quyền tài khoản**.
