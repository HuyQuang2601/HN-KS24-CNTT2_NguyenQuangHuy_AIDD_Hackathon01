# Quy ước làm việc với LensHub

Đọc `docs/specification.md` và `docs/plan.md` trước khi đổi mã. Mỗi lần chỉ thực hiện một bước có thể chạy và kiểm tra độc lập. Ghi đầu vào, HTTP status và kết quả thực tế vào phiếu sau khi kiểm tra.

## Hợp đồng dự án

- Dùng Java 17, Gradle Wrapper, Spring Boot 3, MySQL 8 và React/Vite. Giữ API hiện có và thứ tự đơn theo id tăng dần. Tên mới bằng tiếng Anh. Dùng camelCase trong JSON và snake_case trong MySQL.
- Controller đọc tham số và trả JSON. Service kiểm tra nghiệp vụ, tính tiền và quản lý giao dịch. Repository truy vấn dữ liệu. Dùng `ApiException` và trả `{"error":"..."}` cho 400, 404, 409.
- Lấy ngày từ `lenshub.today` và `/api/health`. Không dùng đồng hồ máy, id thiết bị hay giá mẫu trong mã ứng dụng. Dùng LocalDate và số nguyên VND. Không dùng số thực để cộng tiền.
- Khi tạo hoặc gia hạn, kiểm tra khoảng ngày kín trên cùng thiết bị. Ghi cập nhật đơn và lịch sử trong cùng transaction. Không sửa `database/init.sql` hoặc `sample-agent.diff`.
- React gọi API qua `src/api/rentalsApi.js`, báo lỗi dễ hiểu, chặn gửi lặp khi đang xử lý và tải lại dữ liệu sau thao tác. Không lưu lịch sử hoặc kết quả quyết toán chỉ ở trình duyệt.

## Kiểm tra trước khi bàn giao

1. Trong `lenshub-rental/backend` chạy `.\gradlew.bat test` và `.\gradlew.bat bootRun`. Kiểm tra ngày hệ thống qua health.
2. Trong `lenshub-rental/frontend` chạy `npm ci`, `npm run build` và `npm run dev`. Kiểm tra bộ lọc phối hợp, tạo, nhận, gia hạn, trả và báo cáo sau F5.
3. Chỉ chạy tập lệnh thay đổi đơn trên CSDL thử nghiệm. Không nạp lại dữ liệu vào CSDL đang có đơn của người dùng.
4. Kiểm tra `git diff --check`, `git diff --cached --name-only`, `git status`. Không đưa mật khẩu, .env, thư mục IDE, build, .gradle, node_modules, dist hay dữ liệu MySQL vào Git. Commit riêng từng bước.
