# Bật AI Groq và email Gmail cho Cinema

Cập nhật 15/11/2026. Cấu hình chỉ đặt trong `.env` ở gốc dự án `D:\LTM\Cinema_App`, không đặt trong `apps/mobile/.env`.

## 1. AI Groq đã được bật trên máy này

Khóa người dùng cung cấp đã được lưu vào `.env` riêng theo yêu cầu; tài liệu không chứa khóa. Đã thử Groq thật qua công cụ đọc PostgreSQL và qua HTTP API/hàng đợi chat, trả về 2 thẻ phim hợp lệ. Bằng chứng: [kiểm tra catalog](report/ai/live-check.json), [kiểm tra qua API](report/ai/groq-api-check.json). Chưa nghiệm thu đủ 20 tình huống tiếng Việt hoặc điện thoại.

Các biến cấu hình:

```dotenv
AI_PROVIDER=groq
GROQ_API_KEY=DIEN_KHOA_GROQ_TREN_MAY
GROQ_MODEL=openai/gpt-oss-20b
GROQ_REASONING_EFFORT=low
AI_TIMEOUT_MS=45000
AI_DAILY_LIMIT=30
```

**Không chép placeholder đè lên khóa đã cấu hình.** Model `openai/gpt-oss-20b` chạy trên Groq, không yêu cầu tài khoản hoặc thanh toán OpenAI. SDK `openai` chỉ là client tương thích, gọi `https://api.groq.com/openai/v1`.

Groq không chấp nhận JSON Schema cùng công cụ trong một request. Backend tách bước tra cứu catalog và bước tạo JSON cuối, rồi kiểm ID/giá/giờ từ DB. Không bật công cụ tìm web/chạy code của nhà cung cấp. Lịch sử lưu tại PostgreSQL của app.

Để thử: mở Expo Go → đăng nhập → Trợ lý AI → hỏi “Gợi ý 2 phim đang chiếu cho người lớn”. Script kiểm tra riêng:

```powershell
node scripts/ai-live-check.mjs
```

Lệnh gọi Groq thật, có sử dụng hạn mức tài khoản. Gói Free giới hạn request/token; xem [hạn mức](https://console.groq.com/docs/rate-limits) trong tài liệu và mục Limits/Billing của Groq Console. Một lượt chat có thể gọi model nhiều lần. Không cần nâng cấp để bắt đầu nếu gói Free của tài khoản còn hạn mức.

Khóa đã xuất hiện trong chat nên vẫn nên thu hồi tại [API Keys](https://console.groq.com/keys), tạo khóa mới, cập nhật `GROQ_API_KEY` ngay trong `.env` rồi khởi động lại API. Không cần gửi khóa mới qua chat.

## 2. Tạo Gmail riêng để app gửi thư

Dùng **một Gmail cá nhân riêng** cho bài, không cần mua Google Workspace hoặc tên miền. Gmail này gửi mã xác minh, mã đặt lại mật khẩu và xác nhận đặt vé. Email nhận là địa chỉ khách dùng khi đăng ký trong app.

1. Tạo Gmail tại [Google Accounts](https://accounts.google.com/signup).
2. Đăng nhập đúng Gmail mới, mở [Bảo mật tài khoản Google](https://myaccount.google.com/security) và bật **Xác minh 2 bước**.
3. Mở [Mật khẩu ứng dụng](https://myaccount.google.com/apppasswords), đặt tên `Cinema App`, rồi tạo. Lưu riêng mật khẩu ứng dụng 16 ký tự; đây không phải mật khẩu đăng nhập Gmail.
4. Nếu không thấy mục này, kiểm tra xác minh 2 bước và tài khoản đang đăng nhập. Google có thể không hỗ trợ mục này với tài khoản tổ chức, Bảo vệ nâng cao hoặc cấu hình chỉ dùng khóa bảo mật. Xem [hướng dẫn Google](https://support.google.com/mail/answer/185833?hl=vi).

## 3. Cấu hình SMTP trong `.env` gốc

Sửa các biến đã có, không thay toàn bộ file hoặc tạo nhiều dòng cùng tên. Thay địa chỉ mẫu bằng Gmail vừa tạo; `SMTP_USER` và `SMTP_FROM` dùng cùng email.

```dotenv
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=gmail_cua_app@gmail.com
SMTP_PASSWORD=MAT_KHAU_UNG_DUNG_16_KY_TU
SMTP_FROM=gmail_cua_app@gmail.com
```

Nhập mật khẩu ứng dụng liền nhau, bỏ khoảng trắng chia nhóm Google hiển thị. Backend dùng STARTTLS và kiểm chứng chứng chỉ. Không dùng mật khẩu Gmail thông thường.

`EMAIL_ENCRYPTION_KEY` đã có trên máy này và cần giữ nguyên. Khi cài trên máy mới có thể chạy:

```powershell
node scripts/init-email-key.mjs
```

Script chỉ tạo khóa nếu chưa có, không in khóa hoặc ghi đè khóa cũ.

## 4. Khởi động lại và thử email

1. Dừng backend đang chạy bằng `Ctrl+C` ở terminal API, rồi tại thư mục dự án chạy `npm run start:api`. Đổi `.env` cần restart dù dùng watch; không mở hai API cùng cổng 3000.
2. Đăng ký tài khoản khách mới bằng **email thật bạn sở hữu**, ví dụ Gmail cá nhân đang có làm bên nhận. Các tài khoản `@cinema.test` không nhận được thư Internet.
3. Kiểm tra Hộp thư đến/Spam, vào **Tài khoản → Thông tin cá nhân → Xác minh** và nhập mã 8 số. Mã có hạn 15 phút; nếu gửi lại thì dùng mã mới nhất.
4. Đăng xuất → **Quên mật khẩu** → nhận mã → đặt mật khẩu mới → đăng nhập lại.
5. Email xác nhận vé thử sau khi có giao dịch sandbox thành công và email khách đã xác minh; thanh toán vẫn chờ cấu hình riêng.

Nếu chưa có thư, kiểm tra đã restart API, đúng email/mật khẩu ứng dụng và mục Spam. Gmail có hạn mức chống spam, chỉ gửi thử lượng nhỏ. Khi đổi mật khẩu chính Google, mật khẩu ứng dụng có thể bị thu hồi và cần tạo lại.

## 5. Sau khi chấm môn

Đặt `AI_PROVIDER=disabled`, `EMAIL_PROVIDER=disabled` rồi restart/dừng API. Thu hồi khóa Groq và mật khẩu ứng dụng Google khi không dùng nữa. Gmail cá nhân cho lượng thư demo không yêu cầu mua dịch vụ gửi mail riêng; chi phí Groq phụ thuộc gói tài khoản bạn chọn.

## Tiến độ

- [x] Hỗ trợ Groq và lưu khóa riêng trong backend theo yêu cầu.
- [x] Gọi thật qua Groq, đọc DB và trả 2 thẻ phim qua API/hàng đợi.
- [x] 32 kiểm thử AI/provider và lint qua.
- [ ] Kiểm tra đủ 20 tình huống AI và trải nghiệm điện thoại.
- [ ] Bạn tạo Gmail riêng, bật xác minh 2 bước, tạo mật khẩu ứng dụng.
- [ ] Cấu hình SMTP, nhận thư xác minh/đặt lại mật khẩu trong hộp thư thật.

Tài liệu: [Groq Responses](https://console.groq.com/docs/responses-api), [hạn mức Groq](https://console.groq.com/docs/rate-limits), [Mật khẩu ứng dụng Google](https://support.google.com/mail/answer/185833?hl=vi).
