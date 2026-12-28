# Cinema App: Tài liệu ứng dụng đặt vé xem phim Full-Stack (Full Stack Mobile Application Documentation)

**Cinema App** là ứng dụng đặt vé xem phim đa nền tảng. Frontend dùng **React Native (Expo + Expo Router)**, backend dùng **Node.js + Express + Prisma ORM + MySQL**, và **Socket.IO** cập nhật sơ đồ ghế theo thời gian thực. Ứng dụng có 3 vai trò (`CUSTOMER`, `STAFF`, `ADMIN`), thanh toán **VNPAY Sandbox**, vé điện tử **QR**, upload ảnh **Cloudinary**, **Email OTP** qua SMTP và **Trợ lý AI** (Groq / OpenAI).

## Tính năng (Features)

### 1. Khách hàng (`CUSTOMER` — User Management & Booking)

- Xem trang chủ gồm slide **Phim nổi bật**, **Banner sự kiện & ưu đãi**, danh sách phim đang chiếu và xem **Trailer YouTube** trực tiếp.
- Tìm kiếm và lọc phim theo tên, thể loại tại tab **Khám phá**.
- Chọn rạp, ngày chiếu, suất chiếu và chọn ghế trực quan (hỗ trợ **ghế thường** và **ghế đôi hàng cuối**), đồng bộ trạng thái ghế theo thời gian thực qua **Socket.IO**.
- Giữ ghế trong **7 phút**, thanh toán qua cổng **VNPAY Sandbox**, tự động phát hành **vé điện tử kèm mã QR** (`VE-...`).
- **Trợ lý AI** (Groq/OpenAI) tư vấn chọn phim và suất chiếu từ dữ liệu thật trong cơ sở dữ liệu.
- Đăng ký, đăng nhập, xác minh email bằng mã **OTP 6 chữ số** (hiệu lực 15 phút), cập nhật thông tin cá nhân, đổi mật khẩu, quên/đặt lại mật khẩu bằng OTP, xem lịch sử đơn hàng và vé đã đặt.

### 2. Nhân viên kiểm vé (`STAFF` — Staff Check-in Panel)

- Quét mã QR vé bằng camera thiết bị (`expo-camera`) hoặc nhập mã vé (`VE-...`) thủ công để kiểm tra hợp lệ và xác nhận khách vào phòng chiếu.

### 3. Quản trị viên (`ADMIN` — Admin Panel)

- Thống kê tổng quan đơn vé và doanh thu (Dashboard).
- Quản lý phim: thêm, sửa, ẩn/hiện, upload poster lên **Cloudinary** (hoặc lưu cục bộ tại `/media`), gắn link trailer YouTube.
- Quản lý rạp và phòng chiếu: thêm/sửa rạp, tạo phòng theo 3 mẫu chuẩn, bật/tắt hàng ghế đôi cuối phòng.
- Quản lý lịch chiếu: tạo/sửa suất chiếu, thiết lập giá ghế thường & ghế đôi, tạm ngừng bán hoặc hủy suất.
- Quản lý banner sự kiện & ưu đãi (thêm, sửa, xóa, tải ảnh).
- Quản lý danh sách & chi tiết đơn vé.
- Quản lý tài khoản người dùng: phân quyền 3 vai trò (`CUSTOMER`, `STAFF`, `ADMIN`) và khóa/mở khóa tài khoản.

## Công nghệ sử dụng (Technology Stack)

### Frontend Libraries (`apps/mobile`)

- React Native (`0.88.1`), React (`19.3.0`)
- Expo (`~58.0.25`) & Expo Router (`~58.0.31`)
- Expo Camera (`expo-camera`)
- Expo Image Picker (`expo-image-picker`)
- Expo Secure Store (`expo-secure-store`)
- Expo Web Browser (`expo-web-browser`) & Expo Linking (`expo-linking`)
- Socket.IO Client (`socket.io-client`)
- React Native SVG (`react-native-svg`)
- React Native Safe Area Context & React Native Screens
- `@react-native-community/datetimepicker`
- React Native Web (`react-native-web`)

### Backend Libraries (`apps/api`)

- Node.js (`>=22.13.0`, ESM)
- Express (`5.1.0`)
- Prisma ORM (`6.19.3`) & MySQL (Laragon / XAMPP)
- Socket.IO (`4.8.1`)
- Argon2 (`argon2`)
- Zod (`@cinema/contracts`)
- Nodemailer (`nodemailer`)
- OpenAI SDK (`openai` — tương thích cả Groq và OpenAI)
- QRCode (`qrcode`) & Sharp (`sharp`)
- Cloudinary (upload qua REST API, có cơ chế lưu cục bộ dự phòng tại `.runtime/uploads`)
- CORS & Dotenv

### Cấu trúc thư mục (Project Structure)

| Thư mục              | Vai trò                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `apps/api`           | Backend Express + Prisma: xác thực, đặt vé, VNPAY Sandbox, AI chat, Email OTP, upload ảnh, Socket.IO |
| `apps/mobile`        | Ứng dụng React Native + Expo Router cho Khách hàng, Nhân viên kiểm vé và Admin                       |
| `packages/contracts` | Schema kiểm tra dữ liệu đầu vào (Zod) và hàm kiểm tra phân quyền dùng chung                          |
| `database`           | Script nạp dữ liệu mẫu (`database/seeds/index.js`)                                                   |
| `docs`               | Tài liệu cấu hình bổ sung (Android Studio, Email & AI, VNPAY Sandbox)                                |

Chi tiết phân chia file:

- **Backend (`apps/api/src/`)**: `routes/auth.routes.js` (dùng chung), `routes/customer/` (phim, đơn, thanh toán, AI), `routes/staff/` (kiểm vé), `routes/admin/` (quản trị), `services/` (booking, VNPAY, email, AI, upload).
- **Mobile (`apps/mobile/`)**: `app/(customer)/`, `app/(staff)/`, `app/(admin)/` cùng các màn `movie/`, `seats/`, `orders/`, `ticket/`; `src/components/` chia theo nhóm `common/`, `account/`, `movie/`, `booking/`, `chat/`, `admin/`.

## Hướng dẫn kiểm thử (Testing Instructions)

### 1. Dành cho người dùng Android (For Android Users)

- Cài ứng dụng **Expo Go** trên điện thoại Android.
- Kết nối điện thoại và máy tính chạy backend vào **cùng mạng Wi-Fi**.
- Khởi chạy frontend (`npm run dev:mobile`) và quét mã QR hiển thị trên terminal bằng Expo Go.
- Nếu dùng **Android Emulator**, đặt `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`. Muốn build bản native qua Android Studio, xem [docs/ANDROID-STUDIO.md](docs/ANDROID-STUDIO.md).

<!-- Sau khi publish EAS Update theo docs/PUBLISH-QR-POSTMAN.md, lưu ảnh vào docs/images/qr-android.png và bỏ dấu ghi chú dòng dưới: -->
<!-- ![Android Expo Go QR](docs/images/qr-android.png) -->

### 2. Dành cho người dùng iOS (For iOS Users)

- Cài ứng dụng **Expo Go** trên iPhone.
- Kết nối cùng mạng Wi-Fi với máy chạy backend.
- Khởi chạy frontend (`npm run dev:mobile`) và quét mã QR bằng Camera hoặc Expo Go.

<!-- Sau khi publish EAS Update theo docs/PUBLISH-QR-POSTMAN.md, lưu ảnh vào docs/images/qr-ios.png và bỏ dấu ghi chú dòng dưới: -->
<!-- ![iOS Expo Go QR](docs/images/qr-ios.png) -->

### 3. Xem nhanh trên trình duyệt Web (Web Preview)

- Chạy `npm run web --workspace @cinema/mobile` và mở `http://localhost:8081`.

### Lưu ý (Note)

- Khi chưa điền khóa SMTP hoặc Cloudinary, ứng dụng vẫn kiểm thử được nhờ cơ chế **mã OTP được in ra console backend** và **ảnh được lưu cục bộ tại `.runtime/uploads`**. Riêng thanh toán yêu cầu cấu hình khóa **VNPAY Sandbox** trong `.env`.
- Nếu backend được deploy trên hosting miễn phí (Render/Railway...), yêu cầu đầu tiên có thể mất khoảng 30 giây do server ngủ đông. Khi test VNPAY Sandbox từ Internet, dùng tunnel HTTPS `cloudflared` theo [docs/VNPAY-SANDBOX.md](docs/VNPAY-SANDBOX.md).

## Cài đặt Backend (Backend Setup)

### Biến môi trường (Environment Variables)

Sao chép `.env.example` thành `.env` ở thư mục gốc dự án và cấu hình các biến sau:

| Nhóm                          | Biến                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Cơ bản & CSDL                 | `DATABASE_URL`, `PORT`, `HOST`, `NODE_ENV`, `CORS_ORIGINS`, `PUBLIC_API_URL`, `SEED_PASSWORD`  |
| Lưu ảnh (Cloudinary / cục bộ) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `MEDIA_UPLOAD_DIR`     |
| Thanh toán VNPAY Sandbox      | `PAYMENT_PROVIDER`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`                                      |
| Trợ lý AI (Groq / OpenAI)     | `AI_PROVIDER`, `GROQ_API_KEY`, `GROQ_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_TIMEOUT_MS` |
| Email OTP (SMTP)              | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`          |

### Lưu ý (Note)

- Nếu chạy backend cục bộ và test bằng điện thoại thật, hãy dùng **địa chỉ IPv4** của máy tính thay vì `localhost`. Xem IPv4 trên Windows bằng lệnh `ipconfig` trong Command Prompt / PowerShell.
- Sao chép `apps/mobile/.env.example` thành `apps/mobile/.env` và cập nhật `EXPO_PUBLIC_API_URL=http://<IPv4>:3000`. File `apps/mobile/src/services/api.js` tự gắn tiền tố `/api/v1` cho REST API, còn `apps/mobile/src/hooks/useSeatMap.js` dùng URL này để kết nối Socket.IO.
- Với Android Emulator dùng `http://10.0.2.2:3000`. Khi mở bản Web tại `localhost:8081`, app tự trỏ về `http://localhost:3000`.

## Khởi chạy Frontend (Starting the Frontend)

1. Từ thư mục gốc dự án, cài đặt dependencies (monorepo npm workspaces): `npm ci` (hoặc `npm install`).
2. Tạo file `apps/mobile/.env` từ `apps/mobile/.env.example` và điền `EXPO_PUBLIC_API_URL` phù hợp.
3. Khởi chạy Expo Metro bundler:
   - Từ thư mục gốc: `npm run dev:mobile`
   - Hoặc vào `apps/mobile` và chạy: `npm start`
   - Chạy nhanh trên trình duyệt Web: `npm run web --workspace @cinema/mobile`

## Khởi chạy Backend (Starting the Backend)

1. Từ thư mục gốc dự án, cài đặt dependencies: `npm ci` (hoặc `npm install`).
2. Cấu hình `.env` ở thư mục gốc và bật **MySQL** (Laragon / XAMPP).
3. Đồng bộ schema và nạp dữ liệu mẫu:
   ```powershell
   npm run db:push
   npm run db:seed
   ```
4. Khởi chạy server backend:
   - Chế độ phát triển (tự reload): `npm run dev:api` (hoặc vào `apps/api` chạy `npm run dev`)
   - Chế độ thường: `npm run start:api` (hoặc vào `apps/api` chạy `npm start`)
   - Kiểm tra server: `GET http://localhost:3000/health/live` và `GET http://localhost:3000/health/ready`

> **Quan trọng (Important):** Đảm bảo MySQL đang chạy và các biến môi trường trong `.env` đã được thiết lập đầy đủ trước khi khởi chạy backend.

## Tài liệu API (Postman API Documentation)

Cấu hình Postman: tạo biến môi trường `network` với giá trị `http://localhost:3000`. Các endpoint nằm dưới `{{network}}/api/v1`. API yêu cầu đăng nhập gửi header `Authorization: Bearer <accessToken>` (lấy từ `POST /api/v1/auth/login`).

Import sẵn vào Postman:

- Collection: [Cinema-App.postman_collection.json](docs/Cinema-App.postman_collection.json)
- Environment: [Cinema-App.postman_environment.json](docs/Cinema-App.postman_environment.json)
- Hướng dẫn publish mã QR Expo & Postman Docs: [docs/PUBLISH-QR-POSTMAN.md](docs/PUBLISH-QR-POSTMAN.md)

<!-- Sau khi publish Postman Documentation, bỏ dấu ghi chú và thay link: [Postman API Documentation](https://documenter.getpostman.com/view/YOUR_LINK) -->

| Nhóm                            | Endpoint                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health                          | `GET /health/live`, `GET /health/ready`                                                                                                                                                                                                                                                                                                       |
| Xác thực & Tài khoản            | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/me`, `PATCH /api/v1/me`, `GET /api/v1/auth/email/status`, `POST /api/v1/auth/email/request`, `POST /api/v1/auth/email/verify`, `POST /api/v1/auth/password/forgot`, `POST /api/v1/auth/password/reset`, `POST /api/v1/auth/password/change` |
| Khách hàng — Phim, Rạp, Sự kiện | `GET /api/v1/movies`, `GET /api/v1/movies/:id`, `GET /api/v1/cinemas`, `GET /api/v1/showtimes`, `GET /api/v1/showtimes/:id/seats`, `GET /api/v1/events`                                                                                                                                                                                       |
| Khách hàng — Đơn hàng & Vé      | `POST /api/v1/orders/holds`, `GET /api/v1/orders`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/cancel`, `GET /api/v1/orders/:id/tickets`                                                                                                                                                                                               |
| Khách hàng — Thanh toán         | `GET /api/v1/payments/availability`, `POST /api/v1/orders/:id/payment`, `GET /api/v1/payments/vnpay/return`, `GET /api/v1/payments/vnpay/ipn`                                                                                                                                                                                                 |
| Khách hàng — Trợ lý AI          | `GET /api/v1/ai/status`, `POST /api/v1/ai/chat`                                                                                                                                                                                                                                                                                               |
| Nhân viên kiểm vé               | `POST /api/v1/staff/tickets/inspect`, `POST /api/v1/staff/tickets/check-in`                                                                                                                                                                                                                                                                   |
| Quản trị viên (`ADMIN`)         | `/api/v1/admin/movies`, `/api/v1/admin/posters`, `/api/v1/admin/cinemas`, `/api/v1/admin/cinemas/:id/auditoriums`, `/api/v1/admin/auditoriums/:id`, `/api/v1/admin/showtimes`, `/api/v1/admin/events`, `/api/v1/admin/orders`, `/api/v1/admin/order-stats`, `/api/v1/admin/users`                                                             |

## Hướng dẫn sử dụng (User Manual)

### 1. Backend (Cài đặt Database, Tài khoản mẫu & Cấu hình mở rộng)

#### Cài đặt Database (MySQL — Laragon / XAMPP)

- Khởi động dịch vụ **MySQL** (mặc định Laragon: host `127.0.0.1`, port `3306`, user `root`, mật khẩu trống).
- Đảm bảo `DATABASE_URL=mysql://root:@127.0.0.1:3306/cinema_app` trong `.env`. Tạo database `cinema_app` nếu chưa có.
- Chạy lần lượt:
  ```powershell
  npm run prisma:generate
  npm run db:push
  npm run db:seed
  ```
  Dữ liệu mẫu gồm 2 rạp tại Đà Nẵng, 6 phòng chiếu (Phòng 01 có hàng ghế đôi H1–H4), 5 phim mẫu có poster Cloudinary & trailer YouTube, 3 banner sự kiện, suất chiếu cho 4 ngày tới và 3 tài khoản mẫu.
- Xem dữ liệu trực quan bằng `npm run prisma:studio` hoặc HeidiSQL / phpMyAdmin.

#### Tài khoản mẫu (Demo Accounts)

Mật khẩu mặc định là `123456` (cấu hình qua `SEED_PASSWORD` trong `.env`).

| Email                  | Mật khẩu | Vai trò                     |
| ---------------------- | -------- | --------------------------- |
| `customer@cinema.test` | `123456` | Khách hàng (`CUSTOMER`)     |
| `staff@cinema.test`    | `123456` | Nhân viên kiểm vé (`STAFF`) |
| `admin@cinema.test`    | `123456` | Quản trị viên (`ADMIN`)     |

#### Cấu hình dịch vụ bổ sung & Thẻ test VNPAY

- Hướng dẫn chạy Android Studio: [docs/ANDROID-STUDIO.md](docs/ANDROID-STUDIO.md)
- Hướng dẫn cấu hình AI Groq & Email Gmail: [docs/EMAIL-AI-SETUP.md](docs/EMAIL-AI-SETUP.md)
- Hướng dẫn đăng ký khóa VNPAY Sandbox: [docs/VNPAY-SANDBOX.md](docs/VNPAY-SANDBOX.md)
- Hướng dẫn publish mã QR Expo & Postman Docs: [docs/PUBLISH-QR-POSTMAN.md](docs/PUBLISH-QR-POSTMAN.md)

Thẻ test VNPAY Sandbox:

| Trường         | Giá trị               |
| -------------- | --------------------- |
| Ngân hàng      | `NCB`                 |
| Số thẻ         | `9704198526191432198` |
| Tên chủ thẻ    | `NGUYEN VAN A`        |
| Ngày phát hành | `07/15`               |
| OTP            | `123456`              |

### 2. Frontend (Hướng dẫn thao tác theo từng vai trò)

#### Khách hàng (`CUSTOMER`)

1. Đăng nhập bằng `customer@cinema.test` / `123456`, hoặc đăng ký tài khoản mới (lấy mã OTP 6 số trong email hoặc console server để xác minh).
2. Tại **Trang chủ** / **Khám phá**: xem banner sự kiện, phim nổi bật, lọc theo thể loại, mở chi tiết phim và xem trailer YouTube.
3. Chọn rạp, ngày và suất chiếu → chọn ghế trống (ghế thường hoặc ghế đôi hàng cuối, cập nhật real-time) → giữ ghế (hiệu lực 7 phút).
4. Nhấn **Thanh toán VNPAY Sandbox** và thanh toán bằng thẻ test NCB → nhận vé điện tử kèm **mã QR** tại tab **Vé của tôi**.
5. Mở tab **Trợ lý AI** để hỏi gợi ý phim/suất chiếu, hoặc vào **Tài khoản** để sửa tên, đổi/quên mật khẩu.

#### Nhân viên kiểm vé (`STAFF`)

1. Đăng nhập bằng `staff@cinema.test` / `123456`.
2. Mở màn hình **Kiểm vé**, cấp quyền camera để quét mã QR trên vé khách hàng hoặc nhập trực tiếp mã vé (`VE-...`).
3. Kiểm tra thông tin suất chiếu/ghế và xác nhận **Check-in** cho khách vào phòng.

#### Quản trị viên (`ADMIN`)

1. Đăng nhập bằng `admin@cinema.test` / `123456`.
2. Theo dõi doanh thu và số lượng đơn vé tại **Dashboard**.
3. Dùng các tab quản lý để thêm/sửa phim (upload poster, link YouTube), quản lý rạp & phòng chiếu (bật/tắt ghế đôi), tạo/chỉnh sửa suất chiếu, cập nhật banner sự kiện, xem đơn hàng và phân quyền/khóa tài khoản người dùng.
