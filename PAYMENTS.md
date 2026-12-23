# Thanh toán sách bằng PayPal

Mỗi sách có giá cố định **129.000đ**. Độc giả mua một lần để mở toàn bộ chương cho tài khoản đó. Quản trị viên được xem nội dung để quản lý sách.

## Chạy dự án

1. Sao chép `.env.example` thành `.env` nếu chưa có. Điền `PAYPAL_CLIENT_ID` và `PAYPAL_CLIENT_SECRET` của REST App.
2. Mở Docker Desktop và chạy `docker compose up --build -d`.
3. Truy cập `http://localhost:3000`. Server tự chạy migration bổ sung khi khởi động; không cần xóa volume hoặc chạy lại `init.sql` trên dữ liệu đang dùng.

Chạy Node trực tiếp: `npm install`, đặt `DB_HOST=localhost`, `DB_PORT=5433`, `MEILI_HOST=http://localhost:7700` trong `.env`, rồi `npm start` sau khi dịch vụ dữ liệu đã sẵn sàng.

## Cấu hình

- `PAYPAL_MODE=sandbox` để thử nghiệm. Dùng tài khoản **Sandbox Personal** làm người mua, khác tài khoản Business nhận tiền. Username/Password/Signature của Classic API không dùng trong tích hợp REST Orders v2 này.
- `APP_URL=http://localhost:3000` là địa chỉ công khai của ứng dụng, dùng cho đường quay về từ PayPal. Khi triển khai, đặt đúng tên miền HTTPS.
- `COOKIE_SECURE=true` khi dùng HTTPS, `false` cho localhost HTTP. Phiên đăng nhập lưu trong cookie HttpOnly và bảng Sessions, có hạn 7 ngày.
- `PAYPAL_VND_PER_USD=25800` là **tỷ giá mẫu do chủ website cấu hình**, không phải tỷ giá thị trường hoặc tỷ giá trực tiếp của PayPal. Ví dụ này gửi 5,00 USD cho sách 129.000đ. Cần đặt tỷ giá phù hợp trước khi thu tiền thật. Số USD được làm tròn đến cent; tỷ giá và số tiền được lưu tại thời điểm tạo đơn và hiển thị trước khi người mua thanh toán.
- PayPal Checkout không hỗ trợ VND. Tài liệu: https://developer.paypal.com/api/codes/currency
- Chỉ đổi sang `PAYPAL_MODE=live` sau khi thay bằng Client ID/Secret của REST App Live. Không đưa Secret vào mã nguồn hay trình duyệt.

## Sử dụng

Độc giả đăng nhập, mở sách và bấm mua quyền đọc. PayPal đưa người mua về ứng dụng sau khi duyệt. Máy chủ capture và kiểm tra mã đơn, mã tham chiếu, tiền tệ, số tiền, trạng thái trước khi cấp quyền đọc. Hủy hoặc giao dịch pending không mở sách.

Menu tài khoản → **Sách đã mua / Thanh toán** để mở lại sách hoặc kiểm tra giao dịch nếu mất kết nối sau khi duyệt PayPal. Với đơn chưa duyệt, mở lại sách và chọn thanh toán để tiếp tục đơn cũ. Không tạo giao dịch mới khi giao dịch trước đang xử lý.

Quản trị → **Doanh thu & Thanh toán** để xem doanh số gộp VND, số USD thu qua PayPal, doanh số hôm nay theo giờ Việt Nam, số lượt mua thành công và danh sách người mua/sách/mã giao dịch. Hỗ trợ tìm kiếm, lọc trạng thái và phân trang. Chỉ giao dịch COMPLETED tính doanh số.

## Kiểm tra

`npm test` kiểm tra API bằng PostgreSQL giả lập và phản hồi PayPal mô phỏng, cùng giao diện bằng DOM giả lập. Kiểm tra Sandbox đầu cuối cần Docker/PostgreSQL và người dùng đăng nhập tài khoản Sandbox Personal để duyệt giao dịch.

Phạm vi hiện tại là bán quyền đọc và kiểm tra giao dịch khi người dùng quay lại hoặc bấm kiểm tra. Chưa tự đồng bộ hoàn tiền/tranh chấp qua webhook. Các số doanh thu là doanh số gộp, chưa trừ phí/hoàn tiền; không dùng làm báo cáo quyết toán ròng.
