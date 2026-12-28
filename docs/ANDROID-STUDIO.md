# Tự chạy Cinema bằng Android Studio

Bạn sẽ tự thực hiện phần chạy native theo yêu cầu ngày 15/11/2026. Lượt build và máy ảo tạm do mình mở đã dừng; **chưa có APK thành công hoặc kết quả nghiệm thu native**. Backend và Expo Go hiện có được giữ lại.

## 1. Chuẩn bị backend và Metro

Mở terminal tại `D:\LTM\Cinema_App`:

```powershell
npm run db:start
npm run db:migrate
npm run dev:api
```

Nếu API đã chạy ở cổng 3000 thì không mở thêm bản thứ hai. Mở terminal khác cho Metro nếu cổng 8081 chưa chạy:

```powershell
npm run dev:mobile
```

API trong `apps/mobile/.env` hiện là `http://192.168.1.63:3000`, phục vụ điện thoại cùng Wi-Fi. Máy ảo Android cũng có thể dùng địa chỉ đó nếu truy cập được. `localhost` trong Android là chính thiết bị; địa chỉ đặc biệt về máy tính của Android emulator là `10.0.2.2`. Không đổi `.env` sang địa chỉ emulator nếu vẫn cần Expo Go trên điện thoại, trừ khi bạn chủ động chọn môi trường.

## 2. Mở project

Trên máy hiện tại đã có thư mục **`D:\LTM\Cinema_App\apps\mobile\android`** do Expo sinh. Android Studio → Open → chọn thư mục này → chờ Gradle sync.

Nếu giải nén gói source sang máy khác hoặc thư mục Android chưa có:

```powershell
npm install
npm exec --workspace @cinema/mobile -- expo prebuild --platform android --no-clean --no-install
```

Expo SDK hiện tại mặc định có thể làm sạch thư mục native khi prebuild. Dùng `--no-clean` như trên để cập nhật cấu hình mà không chủ động xóa project native. Sửa cấu hình lâu dài trong `app.json`/config plugin, vì Android là thư mục sinh tự động và không nằm trong ZIP source.

## 3. Gradle/JDK/SDK

- Trong Settings → Build Tools → Gradle, chọn JDK tương thích Gradle của project. Máy này có Embedded JBR tại `C:\Program Files\Android\Android Studio\jbr` (Java 25) đã được xác định; Java mặc định ngoài Studio là Java 26, không mặc định coi hai môi trường giống nhau.
- Project dùng Gradle wrapper 9.4.1. Lần đầu cần tải wrapper và các dependency từ kho Gradle/Google/Maven; lượt tải trước đã dừng, có thể phải tiếp tục tải.
- SDK trên máy ở `C:\Users\Admin\AppData\Local\Android\Sdk`. Nếu Studio báo thiếu platform/build-tools/NDK, dùng SDK Manager cài đúng phiên bản mà project yêu cầu; không tùy ý hạ phiên bản Gradle/React Native để bỏ lỗi.
- Nếu cần `local.properties`, để Android Studio tạo `sdk.dir` theo SDK của máy. Không đưa đường dẫn máy cá nhân vào source dùng chung.

## 4. Chạy debug

Chọn máy ảo trong Device Manager (máy này có `Medium_Phone`) hoặc điện thoại đã bật USB debugging → chọn cấu hình `app`, variant `debug` → Run. Debug cần Metro ở 8081.

Nếu điện thoại USB không tải được JavaScript từ Metro, chạy theo thiết bị bạn đang chọn:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices
# Khi chỉ có đúng một thiết bị cần chạy:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8081 tcp:8081
```

Cấu hình native đã được sửa để quyền camera QR không bị phần chọn ảnh vô tình loại bỏ. `expo-system-ui` được thêm để chế độ tối áp dụng đúng. Plugin `plugins/withLanApi.cjs` cho phép HTTP tới đúng host API LAN; HTTPS là mặc định cho server công khai. Debug thêm localhost/10.0.2.2 để Metro chạy. Khi đổi API host, chạy lại prebuild bằng lệnh ở mục 2.

## 5. Thử và ghi nhận

Làm theo [NATIVE-ACCEPTANCE](report/NATIVE-ACCEPTANCE.md), bắt đầu đăng nhập/đăng xuất, Back ở lịch chiếu, bàn phím form tài khoản, camera/nhập mã. Ghi thiết bị và phiên bản Android thực tế. Các phần AI, SMTP và thanh toán vẫn cần tài khoản dịch vụ trong [USER-CHECKLIST](USER-CHECKLIST.md).

Build APK riêng cho bài nộp thực hiện sau khi debug chạy ổn. Template hiện dùng khóa debug cho bản release thử nội bộ; không coi đó là khóa phát hành lên cửa hàng. Khi cần bản nộp, ghi rõ build nào, API nào và cách cài; đừng nộp ZIP source như một APK.
