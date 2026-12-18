# LensHub Rental

Ứng dụng quản lý đơn thuê máy ảnh và ống kính. Xem [phiếu nộp và kết quả chạy](submission.md), [quy ước](AGENTS.md), [đặc tả API](docs/specification.md) và [kế hoạch](docs/plan.md).

## Khởi động trên Windows

Cần JDK 17 (kiểm tra `JAVA_HOME`), MySQL 8, Node.js 18+ và npm. Dùng Gradle Wrapper trong dự án. Lần chạy đầu cần Internet.

1. Mở PowerShell ở thư mục chứa README. Vào thư mục ứng dụng và tạo cấu hình nếu chưa có.

   ```powershell
   Set-Location lenshub-rental
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   ```

2. Trong `.env`, đặt DB_URL, DB_USERNAME và DB_PASSWORD cho MySQL trên máy. Giữ LENSHUB_TODAY=2026-12-21. Tài khoản ứng dụng cần quyền tạo bảng lịch sử trên CSDL này. Không đưa `.env` vào Git.

3. Chỉ nạp dữ liệu trên MySQL dành cho bài thử. **Tệp init.sql xoá và tạo lại toàn bộ lenshub_db.** Dừng backend trước khi nạp. Nếu đã có dữ liệu cần giữ, hãy dùng một máy chủ thử riêng.

   ```powershell
   Get-Content database/init.sql | mysql -u root -p
   ```

4. Khởi động backend từ `lenshub-rental/backend`. Khi Hibernate khởi động, bảng `rental_extensions` được tạo nếu còn thiếu.

   ```powershell
   Set-Location backend
   .\gradlew.bat bootRun
   ```

5. Mở một PowerShell khác ở thư mục chứa README.

   ```powershell
   Set-Location lenshub-rental/frontend
   npm.cmd ci
   npm.cmd run dev
   ```

Mở [LensHub](http://localhost:5173/) và kiểm tra [ngày hệ thống](http://localhost:8080/api/health). Vite chuyển tiếp `/api` tới cổng 8080. Trên macOS dùng `./gradlew`, `npm` và `mysql -u root -p < database/init.sql` ở các thư mục tương ứng.

## Thao tác

- Tại **Đơn thuê**, chọn trạng thái, loại và ngày. Bấm **Đặt lại** để bỏ cả ba bộ lọc. Khi tạo đơn mới, ngày mặc định lấy từ backend.
- **Nhận máy** khả dụng cho đơn đã đặt trong kỳ thuê. **Gia hạn** cho phép thêm 1–7 ngày mỗi lần. Biểu tượng đồng hồ ở cuối hàng mở lịch sử của riêng đơn đó.
- Khi **Trả máy**, nhập phí hư hỏng theo đồng hoặc để trống. Xem lại các khoản đã lưu bằng **Quyết toán**. Đơn trả sớm giữ nguyên tiền thuê và phí gia hạn.
- Trong **Báo cáo trả máy**, chọn hai mốc ngày trả thực tế và bấm **Xem báo cáo**. Mặc định là đầu tháng tới ngày hệ thống.

## Kiểm thử

Chạy từng lệnh từ thư mục tương ứng.

| Thư mục | Lệnh | Mục đích |
|---|---|---|
| `lenshub-rental/backend` | `.\gradlew.bat test` | Kiểm tra bậc giá, trần, làm tròn và số lớn |
| `lenshub-rental/frontend` | `npm.cmd run build` | Đóng gói React |
| Gốc kho mã | `node checks/verify.mjs --sample-data` | Gọi API thật tại 127.0.0.1:8080 và so kết quả với dữ liệu mẫu |

**Bộ kiểm thử API có ghi dữ liệu.** Chỉ chạy trên bản thử mới nạp từ init.sql, sau khi bật backend và trước khi sửa bất kỳ đơn nào. Kịch bản chạy theo thứ tự, dừng ở lần sai đầu tiên và in `All sample checks passed.` khi đạt. Không cần chạy frontend cho bước này.
