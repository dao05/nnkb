# BookVerse – Thư viện sách trực tuyến và nhận diện văn bản

BookVerse giúp độc giả tìm sách, mua quyền đọc, đọc hoặc nghe từng chương và trích xuất văn bản từ ảnh. Quản trị viên có thể biên tập sách, kiểm duyệt đánh giá và theo dõi doanh thu.

[Chạy thử](#chạy-thử) · [Thư viện](#thư-viện-và-tìm-kiếm) · [Đọc và nghe](#đọc-và-nghe-sách) · [OCR](#quét-và-sửa-văn-bản-ocr) · [Đánh giá](#đánh-giá-và-kiểm-duyệt) · [Quản trị](#quản-trị) · [Kiểm thử](#kiểm-thử)

## Phân quyền

| Vai trò | Chức năng |
| --- | --- |
| Khách | Xem danh mục, tìm sách, xem thông tin và mục lục, đọc đánh giá công khai, hỏi chatbot, quét ảnh và sửa văn bản OCR. |
| Độc giả đã đăng nhập | Lưu sách yêu thích, gửi đánh giá, mua sách, xem giao dịch, đọc và nghe sách đã mua, tiếp tục đọc từ lịch sử. |
| Quản trị viên | Đọc và nghe toàn bộ sách, quản lý nội dung và đánh giá, xem thống kê, giao dịch và doanh thu. |

## Chạy thử

Cài Docker có Docker Compose. Mở terminal tại thư mục chứa `docker-compose.yml`. Nếu chưa có `.env`, tạo bản sao từ `.env.example`. Giữ lại cấu hình hiện có nếu dự án đã chạy trước đó.

~~~powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --build
docker compose ps -a
~~~

Cấu hình mặc định dùng GPU NVIDIA cho Ollama. Nếu máy chỉ có CPU, bỏ dòng `gpus: all` trong dịch vụ `ollama` trước khi chạy. Lần đầu cần Internet để tải các thành phần và mô hình AI.

Mở [BookVerse](http://localhost:3000) hoặc kiểm tra [trạng thái API](http://localhost:3000/api/health). Cơ sở dữ liệu mới được khởi tạo từ [init.sql](init.sql) có hai tài khoản mẫu.

| Vai trò | Tên đăng nhập | Mật khẩu mẫu |
| --- | --- | --- |
| Quản trị viên | `admin` | `admin123` |
| Độc giả | `docgia` | `123456` |

Chỉ dùng các tài khoản này trong môi trường thử nghiệm. Đổi thông tin đăng nhập mặc định trước khi triển khai công khai. Không đưa tệp `.env` chứa khóa bí mật lên kho mã nguồn.

**Cách thử nhanh** — Đăng nhập bằng tài khoản quản trị, chọn một cuốn có chương, bấm **Đọc ngay** rồi **Nghe chương**. Để thử luồng mua sách của độc giả, thiết lập PayPal Sandbox theo [hướng dẫn thanh toán](PAYMENTS.md).

## Thư viện và tìm kiếm

- Duyệt sách theo thể loại, sắp xếp theo lượt đọc hoặc điểm đánh giá. [Danh sách mặc định](src/config/categories.js) có 24 thể loại, gồm Truyện thiếu nhi, Giáo khoa & tham khảo, Công nghệ & lập trình, Văn học Việt Nam và Khoa học viễn tưởng.
- Xem ảnh bìa, tên tác giả, mô tả, thông tin xuất bản, mục lục, đánh giá và sách cùng thể loại.
- Đăng ký hoặc đăng nhập để thêm, bỏ sách khỏi tủ yêu thích và xem lịch sử đọc theo tài khoản.

### Meilisearch hoạt động thế nào?

PostgreSQL lưu dữ liệu gốc. BookVerse sao chép thông tin tra cứu của từng cuốn sang một chỉ mục Meilisearch. Khi quản trị viên thay đổi danh mục, ứng dụng cập nhật chỉ mục này.

Ví dụ, khi bạn gõ **Toán**, ứng dụng gửi từ khóa đến [API tìm kiếm](http://localhost:3000/api/search?q=To%C3%A1n). Meilisearch đối chiếu tên sách, tác giả, thể loại, mã sách, mô tả và tóm tắt. Vì vậy, kết quả có thể gồm cả sách có từ “Toán” trong mô tả. Nội dung đầy đủ của từng chương không nằm trong các trường tìm kiếm.

Nếu Meilisearch gặp lỗi, máy chủ chuyển sang tìm trong PostgreSQL. Khi dữ liệu tìm kiếm bị cũ, quản trị viên có thể bấm **Đồng bộ Meilisearch** trên trang quản trị hoặc gửi `POST /api/search/reindex` bằng phiên đã đăng nhập để lập lại chỉ mục.

### Chatbot tư vấn sách

Mở **Tư vấn sách AI** tại trang chủ hoặc trang chi tiết. Thử hỏi “Có sách nào tên Toán không?” để tra cứu tên sách, hoặc “Gợi ý truyện thiếu nhi dễ đọc” để tìm theo nhu cầu. Bấm vào sách được đề xuất để xem chi tiết. Chọn **Hỏi lại từ đầu** để xóa ngữ cảnh cuộc trò chuyện.

Chatbot tra cứu tên sách trong danh mục, kể cả sách chưa có chương. Phạm vi hỗ trợ gồm chọn sách, trao đổi về tác phẩm và hướng dẫn sử dụng BookVerse.

## Đọc và nghe sách

1. **Mua quyền đọc.** Đăng nhập, mở trang chi tiết và chọn thanh toán qua PayPal. Máy chủ kiểm tra giao dịch trước khi cấp quyền. Đơn đã hủy hoặc còn chờ xử lý chưa mở khóa sách.
2. **Mở lại sách.** Vào **Sách đã mua / Thanh toán** để xem giao dịch, kiểm tra đơn sau khi mất kết nối hoặc mở sách đã mua.
3. **Đọc theo chương.** Chọn chương từ mục lục hoặc dùng nút trước và sau. Điều chỉnh cỡ chữ, chọn nền sáng, giấy vàng hoặc tối. Mở lịch sử đọc để đọc tiếp.
4. **Nghe chương.** Giọng Piper tiếng Việt đọc lần lượt từng đoạn. Có thể thay đổi tốc độ, tạm dừng, tiếp tục hoặc dừng. Khi đổi chương, âm thanh chương cũ sẽ dừng.

Giá hiển thị theo VND. Máy chủ quy đổi sang USD theo tỷ giá cấu hình trong `PAYPAL_VND_PER_USD`. Xem [PAYMENTS.md](PAYMENTS.md) để cấu hình khóa PayPal, chế độ Sandbox và tỷ giá.

## Quét và sửa văn bản OCR

1. Tải ảnh trang sách lên, chọn tiếng Việt hoặc tiếng Anh. Có thể kéo chuột để khoanh vùng cần đọc. API nhận ảnh tối đa 15 MB.
2. Quét bằng Tesseract rồi kiểm tra văn bản, độ tin cậy, số từ, số ký tự và thời gian xử lý.
3. Chọn **AI sửa OCR** để so sánh bản đề xuất với bản gốc. Kiểm tra kỹ tên riêng và số liệu trước khi chọn **Dùng bản sửa** hoặc **Giữ bản gốc**. Có thể khôi phục bản gốc sau khi áp dụng.
4. Sao chép kết quả, tải tệp `.txt` hoặc dịch sang tiếng Việt. Bấm **Đặt lại** để bắt đầu lượt quét mới.

**Lưu ý về dữ liệu** — Tesseract và mô hình sửa OCR chạy trên máy chủ BookVerse. Chức năng dịch gửi văn bản đến dịch vụ bên ngoài. Tránh dùng nút dịch với nội dung nhạy cảm.

## Đánh giá và kiểm duyệt

Độc giả đăng nhập, nhập tên hiển thị, số điện thoại, chọn từ 1 đến 5 sao và viết nhận xét. Số điện thoại không hiển thị trong danh sách đánh giá công khai.

| Kết quả | Điều kiện xử lý |
| --- | --- |
| Từ chối ngay | Máy chủ phát hiện chuỗi ký tự rác, từ tục, một số kiểu viết né bộ lọc, lời xúc phạm, nội dung trùng hoặc gửi quá nhanh. Biểu mẫu hiển thị lý do để người viết sửa. |
| Chờ duyệt | AI đánh dấu nội dung đáng ngờ, hệ thống phát hiện thông tin liên hệ trong tên hoặc nhận xét, hoặc AI chưa phản hồi. Đánh giá được ẩn cho đến khi quản trị viên duyệt. |
| Đăng công khai | Đánh giá vượt qua các bước kiểm tra và được AI cho phép hoặc quản trị viên phê duyệt. |

Giới hạn áp dụng theo tài khoản, kể cả khi đổi tên hiển thị hoặc số điện thoại.

- Hai lần gửi cho cùng một sách phải cách nhau ít nhất 30 giây.
- Mỗi tài khoản gửi tối đa 5 đánh giá trong 5 phút trên toàn thư viện.
- Nội dung trùng trên cùng một sách bị chặn trong 24 giờ. Nội dung trùng từ 15 ký tự sau chuẩn hóa trên các sách khác nhau bị chặn trong 5 phút.

Bộ lọc có thể bỏ sót hoặc hiểu nhầm ngữ cảnh. Quản trị viên có thể xem lại các đánh giá đã đăng và đang chờ duyệt.

## Quản trị

| Khu vực | Thao tác |
| --- | --- |
| Tổng quan | Xem số đầu sách, số thể loại và tổng lượt đọc. |
| Quản lý sách | Thêm, sửa, xóa sách, tải bìa, nhập thông tin xuất bản, chọn thể loại, thêm và chỉnh sửa từng chương. |
| Quản lý đánh giá | Xem nội dung, thông tin người gửi và lý do chờ duyệt. Phê duyệt để công khai hoặc xóa đánh giá vi phạm. |
| Doanh thu & Thanh toán | Xem doanh thu VND, số USD thu qua PayPal, doanh thu hôm nay theo giờ Việt Nam và lượt mua thành công. Tìm kiếm, lọc trạng thái và xem chi tiết người mua, sách, mã giao dịch. Chỉ đơn `COMPLETED` được tính vào doanh thu. |

### API quản trị bổ sung

Các đường dẫn sau yêu cầu phiên quản trị. Có thể gọi trực tiếp qua HTTP để xử lý dữ liệu hàng loạt.

| Phương thức và đường dẫn | Công dụng |
| --- | --- |
| `POST /api/products/:id/duplicate` | Nhân bản một sách. |
| `POST /api/products/bulk-duplicate`, `POST /api/products/bulk-delete` | Nhân bản hoặc xóa nhiều sách. |
| `GET /api/export/excel`, `GET /api/export/json`, `GET /api/export/xml` | Xuất danh mục theo định dạng đã chọn. |
| `POST /api/export/import` | Nhập tệp XLS, XLSX, JSON hoặc XML qua trường `file` của biểu mẫu multipart. |
| `GET /api/orders`, `PATCH /api/orders/:id/status` | Xem danh sách và cập nhật trạng thái đơn hàng. |

## Cấu trúc và vận hành

| Thành phần | Vai trò |
| --- | --- |
| [public/](public/) | Giao diện HTML, Tailwind CSS và JavaScript. |
| [src/](src/) | Máy chủ Node.js và Express, định tuyến API, kiểm tra quyền truy cập, xử lý nghiệp vụ và truy vấn dữ liệu. |
| [migrations/](migrations/) | Các thay đổi cấu trúc PostgreSQL sau khi khởi tạo. |
| [docker-compose.yml](docker-compose.yml) | Cấu hình ứng dụng ở cổng 3000, PostgreSQL ở cổng 5433, Meilisearch ở cổng 7700 và các dịch vụ AI. |
| [voice/](voice/) | Dịch vụ tổng hợp giọng nói tiếng Việt bằng Piper. |
| [tests/](tests/) | Kiểm thử tự động cho giao diện, ảnh bìa, AI, đánh giá, phân quyền và thanh toán. |

Ollama mặc định chạy Qwen3 4B Instruct cho chatbot, sửa OCR và kiểm duyệt. Dịch vụ `ai_init` tải mô hình vào volume `ai_models` và tự thoát khi hoàn tất. Có thể đổi mô hình bằng biến `AI_MODEL` trong `.env` rồi chạy lại Docker Compose.

~~~bash
# Xem mô hình đã tải và nhật ký khởi tạo
docker compose exec ollama ollama list
docker compose logs --tail 30 ai_init

# Thử tải lại nếu lần đầu bị gián đoạn
docker compose up -d ai_init

# Xem lỗi ứng dụng
docker compose logs --tail 100 bookverse_app

# Dừng các dịch vụ và giữ lại dữ liệu trong volume
docker compose down
~~~

Giọng đọc sử dụng [Piper VAIS1000 tiếng Việt](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD) với [dữ liệu VAIS-1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus) theo giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Kiểm thử

Tại thư mục dự án, dùng Node.js và npm để cài các gói theo `package-lock.json` và chạy bộ kiểm thử.

~~~bash
npm ci
npm test
~~~

Để kiểm tra thủ công các dịch vụ bên ngoài bộ kiểm thử, hãy thử tìm một tựa sách có trong danh mục, quét một ảnh tiếng Việt, nghe một chương và hoàn thành một giao dịch PayPal Sandbox.
