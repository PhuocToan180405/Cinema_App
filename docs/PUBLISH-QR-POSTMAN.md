# Publish mã QR Expo (Android/iOS) và Postman API Documentation

Hướng dẫn lấy 2 mã QR Expo Go (Android & iOS) và link Postman Documentation để gắn vào `README.md`.

## Phần 1 — Publish Expo (EAS Update) để lấy 2 mã QR

### Chuẩn bị

- Tạo tài khoản miễn phí tại https://expo.dev.
- Muốn người ở mạng khác mở được app, hãy trỏ `EXPO_PUBLIC_API_URL` trong `apps/mobile/.env` tới backend đã deploy online (hoặc tunnel HTTPS) **trước khi publish**. Nếu để `localhost`/IP LAN thì chỉ máy cùng Wi-Fi dùng được.

### Các lệnh (PowerShell, chạy trong `apps/mobile`)

```powershell
cd D:\Cinema_App\apps\mobile
npx expo install expo-updates
npx eas-cli login
npx eas-cli init
npx eas-cli update:configure
npx eas-cli update --branch preview --message "Cinema App preview"
```

### Lấy 2 ảnh QR

1. Vào https://expo.dev → chọn project `cinema-app` → **Updates**.
2. Chọn bản update mới nhất → bấm **Preview** (hiện mã QR có logo Expo ở giữa, dùng cho Android và iOS).
3. Lưu ảnh thành:
   - `docs/images/qr-android.png`
   - `docs/images/qr-ios.png`
4. Trong `README.md`, bỏ dấu ghi chú (`<!-- -->`) ở 2 dòng ảnh QR, hoặc gửi 2 ảnh cho trợ lý chèn giúp.

## Phần 2 — Import và publish Postman API Documentation

1. Mở Postman (Desktop hoặc https://web.postman.co) → **Import** 2 file:
   - `docs/Cinema-App.postman_collection.json`
   - `docs/Cinema-App.postman_environment.json`
2. Chọn Environment **Cinema App - Local** (`network = http://localhost:3000`).
3. Chạy `02. Auth & Account → Đăng nhập (tự lưu token)` để tự lưu `{{token}}`. Dùng `staff@cinema.test` hoặc `admin@cinema.test` khi test nhóm Staff/Admin.
4. Collection `Cinema App API` → bấm `...` → **View documentation** → **Publish** → chọn Environment `Cinema App - Local` → **Publish**.
5. Copy link `https://documenter.getpostman.com/view/...` và dán vào mục **Tài liệu API (Postman API Documentation)** trong `README.md`.
