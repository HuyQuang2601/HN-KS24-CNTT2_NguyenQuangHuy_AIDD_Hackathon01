# Kế hoạch triển khai theo bước

Mỗi bước nghiệp vụ gồm API, lưu trữ và giao diện. Kiểm tra bằng dữ liệu gốc trong MySQL riêng, dùng ngày hệ thống do backend trả về.

| Bước | Công việc giao cho agent | Cách kiểm và điều kiện hoàn tất |
|---|---|---|
| 0 | Lưu nguyên starter kit, lập quy ước và đặc tả. Đọc diff như mã cần phản biện, không áp dụng. | Kiểm tra commit gốc, .env bị loại, 6 thiết bị và 20 đơn. Đối chiếu ba lỗi với các biên trong đặc tả. |
| 1 | Sửa lọc ngày, ghép loại với trạng thái, thêm nhận máy. Giữ tạo đơn. | Lọc 22/12 phải còn #3, #6. Kiểm tra loại sai, ngày không tồn tại, nhận #1 hai lần, #2 và id thiếu. Tạo kỳ một ngày rồi thử đặt trùng. |
| 2 | Thêm bảng lịch sử, tính phí theo bậc và chặn trùng lịch gia hạn. Thêm biểu mẫu, lịch sử từng đơn. | Thử +1, +3, +5, +7, +8, #7 chạm #8, #6 gặp #12 đã huỷ, #9 lần ba, #10 quá hạn. Xem lại lịch sử sau tải lại và xác nhận lỗi không thêm dòng. |
| 3 | Lưu quyết toán và trả sớm. Thêm báo cáo theo ngày trả. | Trả #10, #11, #3. Kiểm tra trần, hư hỏng vượt cọc, sai kiểu và khóa thao tác sau trả. Đối chiếu báo cáo với SQL cho khoảng hai đầu, một ngày, rỗng, thiếu và đảo ngày. |
| 4 | Kiểm tra tích hợp, khả năng dùng trên màn hình nhỏ và ghi phiếu. | Chạy Gradle test, bootRun, gọi API thật và npm run build. Dùng trình duyệt kiểm tra thao tác, F5 và lỗi. Chép kết quả thực, kèm ba phản biện và Git log, diff, status. Rà tệp nhạy cảm trước bàn giao. |
