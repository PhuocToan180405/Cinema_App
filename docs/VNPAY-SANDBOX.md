# VNPAY Sandbox — cấu hình cho bài tập lớn

Cập nhật 15/11/2026. Bạn đã đồng ý dùng sandbox thay cho yêu cầu chuyển tiền thật. App, API, PostgreSQL và luồng phát vé hoạt động thực; **giao dịch tại VNPAY là thử nghiệm, không trừ tiền ngân hàng**. Không cần liên kết Vietcombank, tạo ví hoặc đăng ký hợp đồng nhận tiền thật để thực hiện hướng dẫn sandbox này.

Mã tích hợp đã có. Chưa đánh dấu nghiệm thu với cổng bên ngoài khi chưa có tài khoản test, HTTPS và kết quả giao dịch sandbox của chính bạn. Test tự động ký bằng khóa fixture chỉ kiểm code, không thay thế bước đó.

## 1. Tạo tài khoản môi trường test

**Kiểm tra ngày 15/11/2026:** đường dẫn đăng ký `https://sandbox.vnpayment.vn/devreg/` và bản không có dấu `/` cuối đều trả **HTTP 404**. [Trang đăng nhập sandbox](https://sandbox.vnpayment.vn/merchantv2/Users/Login.htm) vẫn tải được, nhưng nút Đăng ký cũng dẫn về đường dẫn lỗi đó. Chưa xác minh được trang đăng ký thay thế hoạt động; không cần thử đổi HTTP/HTTPS hay dấu `/` cuối.

Nếu chưa có tài khoản test, liên hệ **kythuatctt@vnpay.vn**, địa chỉ được công bố trên [trang hỗ trợ kỹ thuật chính thức](https://sandbox.vnpayment.vn/apis/contact/). Bạn có thể tự gửi mẫu sau; dự án chưa gửi email thay bạn và chưa có xác nhận cấp tài khoản từ VNPAY:

> **Tiêu đề:** Xin tài khoản VNPAY Sandbox cho bài tập lớn sinh viên
>
> Chào bộ phận kỹ thuật VNPAY, em đang làm bài tập lớn ứng dụng đặt vé xem phim bằng React Native và Node.js. Em cần tài khoản merchant sandbox để thử thanh toán, IPN và truy vấn giao dịch, không thu tiền thật. Trang https://sandbox.vnpayment.vn/devreg/ hiện báo 404. Nhờ anh/chị cung cấp đường dẫn đăng ký đang hoạt động hoặc hướng dẫn cấp tài khoản thử nghiệm cùng vnp_TmnCode và vnp_HashSecret. Em cảm ơn.

Sau khi có hướng dẫn từ VNPAY:

1. Tên ứng dụng/website: `Cinema App - Bai tap lon`. Dùng email của bạn và mật khẩu riêng nếu được yêu cầu tạo tài khoản.
2. Nếu cần URL, dùng địa chỉ HTTPS công khai của backend chuẩn bị ở bước 2. App React Native vẫn là ứng dụng di động; địa chỉ này phục vụ tích hợp callback. Không cần làm thêm web admin hay mua tên miền.
3. Nhận `vnp_TmnCode` (Terminal ID) và `vnp_HashSecret` (Secret Key) của môi trường thử nghiệm, rồi cấu hình theo bước 3 bên dưới. Không gửi Secret Key vào chat, ảnh chụp hoặc source.

Trong khi chờ tài khoản, giữ `PAYMENT_PROVIDER=disabled`; chưa thể nghiệm thu thanh toán qua cổng bên ngoài. Không đăng ký production để thay thế sandbox.

## 2. Tạo địa chỉ HTTPS tạm thời, không thuê server

Khởi động PostgreSQL/backend nếu chưa chạy, ở `D:\LTM\Cinema_App`:

```powershell
npm run db:start
npm run db:migrate
npm run dev:api
```

Nếu API đã chạy cổng 3000, dùng tiến trình hiện tại, không mở thêm một API cùng cổng.

Cài `cloudflared` theo [hướng dẫn chính thức Cloudflare](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). Có thể dùng Windows Package Manager:

```powershell
winget install --id Cloudflare.cloudflared --exact
```

Mở terminal mới sau khi cài rồi chạy:

```powershell
cloudflared tunnel --url http://127.0.0.1:3000
```

Copy địa chỉ `https://...trycloudflare.com` được in ra. [Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) miễn phí, không cần tài khoản Cloudflare/tên miền, nhưng tạm thời và phụ thuộc tiến trình trên máy. Dịch vụ backend lúc này có thể được truy cập từ Internet; dùng tài khoản demo với mật khẩu riêng. Dừng terminal tunnel sẽ ngắt truy cập này.

## 3. Cấu hình `.env` ở gốc dự án

Chỉ thêm/sửa các dòng dưới đây trong `.env`, không chép đè cả file và không chỉnh `apps/mobile/.env`:

```dotenv
PAYMENT_PROVIDER=vnpay
VNPAY_TMN_CODE=ma_8_ky_tu_duoc_cap
VNPAY_HASH_SECRET=khoa_bi_mat_sandbox_duoc_cap
PUBLIC_API_URL=https://dia-chi-cua-ban.trycloudflare.com
TRUST_LOOPBACK_PROXY=true
```

Các giá trị bên phải chỉ là mô tả, phải thay bằng dữ liệu thật từ tài khoản **test**. Không thêm URL production: code cố định checkout/querydr tại `sandbox.vnpayment.vn`. `TRUST_LOOPBACK_PROXY=true` chỉ dùng khi cloudflared/reverse proxy chạy ngay trên máy, kết nối backend qua loopback; không đặt trust proxy cho mọi nguồn Internet.

Khóa `TICKET_ENCRYPTION_KEY` trên máy này đã tạo. Giữ nguyên để đọc được vé cũ. Nếu cài ở máy khác và chưa có khóa, dùng `node scripts/init-ticket-key.mjs`.

Khởi động lại API sau khi thay `.env` (kể cả đang dùng `node --watch` vì thay `.env` có thể không tự reload), rồi kiểm tra:

```powershell
node scripts/payment-config-check.mjs
```

Script chỉ báo tên cấu hình còn thiếu, không in khóa, không tạo đơn và không gọi VNPAY. `configured: true` chỉ có nghĩa đủ cấu hình, chưa chứng minh khóa được VNPAY chấp nhận.

## 4. Đăng ký địa chỉ nhận kết quả

Trong cấu hình merchant sandbox/trao đổi với bộ phận kỹ thuật VNPAY, cung cấp:

| Mục | Địa chỉ |
|---|---|
| IPN URL | `https://dia-chi-cua-ban.trycloudflare.com/api/v1/payments/vnpay/ipn` |
| Return URL | `https://dia-chi-cua-ban.trycloudflare.com/api/v1/payments/vnpay/return` |

IPN là thông báo VNPAY gửi đến backend; không cần token đăng nhập khách nhưng bắt buộc chữ ký đúng. Return chỉ đưa người dùng về app, không tự xác nhận đã trả. Không đặt đăng nhập Cloudflare Access trước IPN vì sẽ chặn VNPAY gọi vào. Thử mở `/health/ready` ở địa chỉ HTTPS để kiểm tra tunnel; gọi IPN trống trả `RspCode=97` khi đã cấu hình là bình thường, không phải giao dịch.

Khi chạy lại tunnel và đổi hostname, cập nhật `PUBLIC_API_URL`, khởi động lại API, cập nhật IPN trên VNPAY và tạo đơn mới. Đơn cũ giữ URL đã ký trước đó; không sửa số tiền/tham chiếu của đơn cũ để dùng lại.

## 5. Demo thanh toán

1. Mở app bằng Expo Go như trước, chọn suất còn bán → chọn ghế → giữ ghế → VNPAY Sandbox.
2. Tại trang VNPAY chọn ngân hàng **NCB**, nhập thẻ thử dưới đây. Không cần tài khoản NCB và không nhập thẻ Vietcombank thật.

| Trường | Thẻ mẫu công khai của VNPAY |
|---|---|
| Số thẻ | `9704198526191432198` |
| Tên chủ thẻ | `NGUYEN VAN A` |
| Ngày phát hành | `07/15` |
| OTP thử nghiệm | `123456` |

Nguồn: [Danh sách thẻ test](https://sandbox.vnpayment.vn/apis/vnpay-demo/). Thẻ lỗi/thiếu tiền cũng có trên trang này; dùng giá trị mới nhất nếu VNPAY cập nhật.

3. Hoàn tất trước khi hết 7 phút giữ ghế. Trở lại Cinema → Vé của tôi → mở đơn. Expo Go có thể cần tự chuyển lại app; deep link `cinema://` kiểm riêng trên bản cài native.
4. Backend kiểm HMAC-SHA512, mã merchant, tham chiếu, số tiền, hai mã kết quả và tình trạng giữ ghế. Chỉ IPN/API tra cứu hợp lệ mới phát QR. Vé ghi rõ thử nghiệm.
5. Thử thêm hủy tại cổng, thẻ không đủ số dư, đóng app/mở lại. Không có nút “tự đánh dấu đã trả tiền”.

Nếu cứ “Đang kiểm tra”: giữ đơn để đối chiếu, kiểm tra IPN/URL/key. Worker tra VNPAY khi đến hạn; lỗi mạng không được xem là thành công. Tiền thử đến sau hết hạn chuyển sang `REFUND_PENDING`, không lấy ghế đã được người khác giữ.

Hoàn trong bản sandbox hiện là **sổ ghi nhận mô phỏng do admin xác nhận**, chưa gọi API hoàn tiền VNPAY. Không chuyển khoản ngân hàng để thực hiện bước này. Chỉ ghi rằng đã hoàn trên cổng nếu có kết quả API tương ứng; hiện chức năng đó nằm ngoài phạm vi.

## 6. Dừng sau khi chấm môn

1. Lưu ảnh/video và báo cáo đã che thông tin riêng tư.
2. Đặt `PAYMENT_PROVIDER=disabled`, khởi động lại hoặc dừng backend; dừng terminal cloudflared.
3. Gỡ IPN/ngừng tích hợp trong tài khoản test nếu giao diện cung cấp; xóa khóa sandbox khỏi `.env` khi không cần nữa. Dừng app không tự xóa tài khoản trên VNPAY.
4. Nếu muốn xóa tài khoản test, liên hệ hỗ trợ VNPAY. Chưa xác minh được nút tự xóa tài khoản. Bạn không cần hủy liên kết ngân hàng vì luồng này không liên kết Vietcombank.

Hướng dẫn này chỉ dành cho sandbox. Không mua gói, không ký hợp đồng production, không tự chuyển ứng dụng sang thu tiền thật.

## Checklist tiến độ

- [x] Adapter chỉ gọi VNPAY Sandbox; ký URL và kiểm chữ ký IPN/querydr.
- [x] Giữ nguyên luồng đặt ghế, vé QR, phân quyền và bố cục đen–hổ phách.
- [x] Migration bảo toàn đơn payOS cũ, tách provider/merchant cho đơn mới.
- [x] Kiểm thử tự động trên PostgreSQL `cinema_test`.
- [ ] Tài khoản merchant test và khóa riêng của bạn.
- [ ] HTTPS công khai, đăng ký IPN và kiểm tra từ bên ngoài.
- [ ] Một giao dịch qua trang VNPAY Sandbox thật, đối chiếu IPN/đơn/vé.
- [ ] Demo trên điện thoại: chuyển sang cổng, quay lại app, quét vé.

Tài liệu kỹ thuật: [Thanh toán PAY 2.1.0](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), [querydr](https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr%26refund.html). Thời gian gửi cổng GMT+7; tiền VND trong DB, nhân 100 khi ký request.
