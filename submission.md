# PHIẾU NỘP BÀI – HACKATHON 01

| Thông tin | Giá trị |
|---|---|
| Mã đề | 02 |
| Họ và tên | Nguyễn Quang Huy |
| Lớp | CNTT2 |
| Repository GitHub | [HuyQuang2601/HN-KS24-CNTT2_NguyenQuangHuy_AIDD_Hackathon01](https://github.com/HuyQuang2601/HN-KS24-CNTT2_NguyenQuangHuy_AIDD_Hackathon01) |
| Hệ điều hành | Windows |
| Môi trường chạy | Temurin Java 17.0.19, Node.js v24.22.1, MySQL 8.0.46, Gradle Wrapper 8.10.2 |

## 1. Tài liệu chuẩn bị trước khi triển khai (4.5)

Commit `8ff3067` lưu starter kit. Commit `175b81e` bổ sung tài liệu trước khi sửa mã nghiệp vụ.

- [AGENTS.md](AGENTS.md) quy định cách tổ chức mã, kiểm tra giao dịch và bảo vệ dữ liệu kết nối.
- [docs/specification.md](docs/specification.md) mô tả API, các biên ngày, tiền, trạng thái và phạm vi không làm. Mục **4.3 Trả máy → Quyết định khi trả sớm** ghi câu hỏi, quyết định, lý do và ca kiểm #3. Trả trước hạn giữ nguyên tiền thuê và phí gia hạn, phí trễ bằng 0, cọc chỉ trừ hư hỏng.
- [docs/plan.md](docs/plan.md) chia công việc theo từng nhóm chức năng và điều kiện kiểm tra.

## 2. Bằng chứng chạy thật – lọc và nhận máy (4.1)

Đã chạy Spring Boot bằng `.\gradlew.bat bootRun` và nạp dữ liệu gốc của `database/init.sql` vào MySQL riêng cho kiểm thử. Bản thử dùng tên CSDL `lenshub_check` để tách khỏi `lenshub_db`. Dữ liệu mẫu và ngày hệ thống giữ nguyên. Xem [hướng dẫn chạy lại](README.md).

Từ thư mục gốc, chạy một lần trên dữ liệu mẫu mới nạp. Các mục 2–4 trích đầu ra của **cùng một lần chạy**, không đặt lại dữ liệu giữa các mục.

```powershell
node checks/verify.mjs --sample-data
```

[Kịch bản kiểm tra](checks/verify.mjs) gọi 65 yêu cầu tới `http://127.0.0.1:8080/api`. Mỗi dòng in phương thức, đường dẫn sau tiền tố `/api`, JSON gửi đi nếu có, mã HTTP và trường kết quả cần đối chiếu. Dòng lỗi giữ nguyên nội dung JSON. Ba dòng đầu kiểm tra ngày, số thiết bị và số đơn.

```text
GET /health  200 {"ok":true,"today":"2026-12-21"}
GET /devices  200 6
GET /rentals  200 20
```

Kết quả lọc là danh sách id. Lệnh tạo đơn in lần lượt id, tiền thuê, cọc và trạng thái. Đơn #21 chỉ thuê một ngày, nhận ngay trong ngày đó. Đặt lại cùng thiết bị và ngày bị từ chối.

```text
GET /rentals?date=2026-12-22  200 [1,3,6,7]
GET /rentals?category=LENS&date=2026-12-22&status=PICKED_UP  200 [6,7]
GET /rentals?status=RESERVED&category=CAMERA  200 [1,2,9,19]
GET /rentals?date=2026-13-01  400 {"error":"date is not a valid calendar date"}
GET /rentals?date=2026-02-29  400 {"error":"date is not a valid calendar date"}
GET /rentals?category=FLASH  400 {"error":"Invalid category filter"}
GET /rentals?status=BAD  400 {"error":"Invalid status filter"}
POST /rentals/1/pickup  200 "PICKED_UP"
POST /rentals/1/pickup  409 {"error":"Only RESERVED rentals can be picked up"}
POST /rentals/2/pickup  409 {"error":"Pickup is outside the rental period"}
POST /rentals/9999/pickup  404 {"error":"Rental not found"}
POST /rentals {"deviceId":4,"customerName":"Test Lens","startDate":"2026-12-21","endDate":"2026-12-21"} 201 [21,150000,600000,"RESERVED"]
POST /rentals {"deviceId":4,"customerName":"Test Lens","startDate":"2026-12-21","endDate":"2026-12-21"} 409 {"error":"Device is already rented in this period"}
POST /rentals/21/pickup  200 "PICKED_UP"
```

## 3. Bằng chứng chạy thật – gia hạn và lịch sử (4.2)

Mỗi lần gia hạn thành công in `[endDate, fee, extensionCount, extensionFee, history.length]`. Đơn #6 gia hạn qua kỳ của đơn #12 đã huỷ. Đơn #7 chạm đúng ngày bắt đầu của #8. Đơn #1 đã nhận ở mục 2, thêm 5 ngày rồi thêm 1 ngày. Dòng chi tiết #4 in ngày kết thúc, tổng phí và số dòng lịch sử sau lần bị từ chối.

```text
POST /rentals/1/extend {"newEndDate":"2026-12-23"} 400 {"error":"An extension must add 1 to 7 days"}
POST /rentals/1/extend {"newEndDate":"2026-12-20"} 400 {"error":"An extension must add 1 to 7 days"}
POST /rentals/1/extend {"newEndDate":"2026-12-31"} 400 {"error":"An extension must add 1 to 7 days"}
POST /rentals/1/extend {"newEndDate":"2026-02-30"} 400 {"error":"newEndDate is not a valid calendar date"}
POST /rentals/1/extend {"newEndDate":"26-12-25"} 400 {"error":"newEndDate must be a valid YYYY-MM-DD date"}
POST /rentals/1/extend {} 400 {"error":"newEndDate must be a valid YYYY-MM-DD date"}
POST /rentals/4/extend {"newEndDate":"2026-12-27"} 200 ["2026-12-27",300000,1,300000,1]
POST /rentals/4/extend {"newEndDate":"2026-12-28"} 409 {"error":"Device is booked in the additional days"}
POST /rentals/7/extend {"newEndDate":"2026-12-24"} 409 {"error":"Device is booked in the additional days"}
POST /rentals/6/extend {"newEndDate":"2026-12-25"} 200 ["2026-12-25",360000,1,360000,1]
POST /rentals/1/extend {"newEndDate":"2026-12-28"} 200 ["2026-12-28",1380000,1,1380000,1]
POST /rentals/1/extend {"newEndDate":"2026-12-29"} 200 ["2026-12-29",300000,2,1680000,2]
POST /rentals/1/extend {"newEndDate":"2026-12-30"} 409 {"error":"Maximum of two extensions reached"}
POST /rentals/9/extend {"newEndDate":"2026-12-30"} 409 {"error":"Maximum of two extensions reached"}
POST /rentals/19/extend {"newEndDate":"2027-01-07"} 200 ["2027-01-07",2170000,1,2170000,1]
POST /rentals/10/extend {"newEndDate":"2026-12-21"} 409 {"error":"Rental is overdue"}
POST /rentals/12/extend {"newEndDate":"2026-12-25"} 409 {"error":"Only active rentals can be extended"}
POST /rentals/13/extend {"newEndDate":"2026-12-12"} 409 {"error":"Only active rentals can be extended"}
POST /rentals/9999/extend {"newEndDate":"2026-12-28"} 404 {"error":"Rental not found"}
GET /rentals/1  200 [{"id":3,"oldEndDate":"2026-12-23","newEndDate":"2026-12-28","addedDays":5,"fee":1380000,"performedDate":"2026-12-21"},{"id":4,"oldEndDate":"2026-12-28","newEndDate":"2026-12-29","addedDays":1,"fee":300000,"performedDate":"2026-12-21"}]
GET /rentals/4  200 ["2026-12-27",300000,1]
```

Đối chiếu trực tiếp 5 dòng MySQL sau các thao tác trên.

```sql
SELECT * FROM lenshub_check.rental_extensions;
```

```text
id  added_days  fee      new_end_date  old_end_date  performed_date  rental_id
1   2           300000   2026-12-27    2026-12-25    2026-12-21      4
2   3           360000   2026-12-25    2026-12-22    2026-12-21      6
3   5           1380000  2026-12-28    2026-12-23    2026-12-21      1
4   1           300000   2026-12-29    2026-12-28    2026-12-21      1
5   7           2170000  2027-01-07    2026-12-31    2026-12-21      19
```

## 4. Bằng chứng chạy thật – trả máy và báo cáo (4.3)

Mỗi lần trả thành công in `[status, returnedDate, endDate, rentalFee, extensionFee, lateFee, damageFee, refundAmount, extraCharge]`, đơn vị tiền là đồng.

- #10 trễ 2 ngày, phí trễ 300.000 và hư hỏng 800.000. Cọc 1.000.000, thu thêm 100.000.
- #11 trễ 5 ngày. Phí tính theo bậc là 1.400.000, thu tối đa 1.200.000 bằng cọc.
- #3 trả sớm một ngày, giữ nguyên tiền thuê 1.000.000 và hoàn đủ 800.000 tiền cọc. #21 trả đúng hạn. #6 trả sớm sau gia hạn, giữ phí gia hạn 360.000, trừ 50.000 hư hỏng.
- Báo cáo ngày 21/12 ban đầu rỗng. Sau 5 lượt trả, doanh thu riêng ngày này là 7.170.000.

```text
GET /reports/returns?from=2026-12-04&to=2026-12-20  200 {"returnedCount":5,"lateCount":3,"lateRate":60,"revenue":4280000}
GET /reports/returns?from=2026-12-18&to=2026-12-18  200 {"returnedCount":1,"lateCount":1,"lateRate":100,"revenue":680000}
GET /reports/returns?from=2026-12-21&to=2026-12-21  200 {"returnedCount":0,"lateCount":0,"lateRate":0,"revenue":0}
GET /reports/returns?  400 {"error":"from must be a valid YYYY-MM-DD date"}
GET /reports/returns?from=2026-12-04  400 {"error":"to must be a valid YYYY-MM-DD date"}
GET /reports/returns?to=2026-12-20  400 {"error":"from must be a valid YYYY-MM-DD date"}
GET /reports/returns?from=2026-12-21&to=2026-12-20  400 {"error":"from must not be after to"}
GET /reports/returns?from=2026-12-01&to=2026-12-32  400 {"error":"to is not a valid calendar date"}
POST /rentals/10/return {"damageFee":-1} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":1.5} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":"abc"} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":"100"} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":false} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":null} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/10/return {"damageFee":2147483648} 400 {"error":"damageFee must be a non-negative integer"}
POST /rentals/2/return  409 {"error":"Only PICKED_UP rentals can be returned"}
POST /rentals/9999/return  404 {"error":"Rental not found"}
POST /rentals/10/return {"damageFee":800000} 200 ["RETURNED","2026-12-21","2026-12-19",1200000,0,300000,800000,0,100000]
POST /rentals/11/return  200 ["RETURNED","2026-12-21","2026-12-16",1750000,0,1200000,0,0,0]
POST /rentals/3/return {} 200 ["RETURNED","2026-12-21","2026-12-22",1000000,0,0,0,800000,0]
POST /rentals/21/return {"damageFee":0} 200 ["RETURNED","2026-12-21","2026-12-21",150000,0,0,0,600000,0]
POST /rentals/6/return {"damageFee":50000} 200 ["RETURNED","2026-12-21","2026-12-25",360000,360000,0,50000,450000,0]
POST /rentals/3/return  409 {"error":"Only PICKED_UP rentals can be returned"}
POST /rentals/3/pickup  409 {"error":"Only RESERVED rentals can be picked up"}
POST /rentals/3/extend {"newEndDate":"2026-12-24"} 409 {"error":"Only active rentals can be extended"}
GET /reports/returns?from=2026-12-21&to=2026-12-21  200 {"returnedCount":5,"lateCount":2,"lateRate":40,"revenue":7170000}
GET /reports/returns?from=2026-12-04&to=2026-12-21  200 {"returnedCount":10,"lateCount":5,"lateRate":50,"revenue":11450000}
All sample checks passed.
```

Đối chiếu báo cáo sau các lượt trả bằng SQL độc lập.

```sql
SELECT COUNT(*) returned_count, SUM(returned_date > end_date) late_count,
       ROUND(100 * AVG(returned_date > end_date)) rate,
       SUM(rental_fee + extension_fee + late_fee + damage_fee) revenue
FROM lenshub_check.rentals
WHERE status = 'RETURNED' AND returned_date BETWEEN '2026-12-04' AND '2026-12-21';
```

```text
returned_count  late_count  rate  revenue
10              5           50    11450000
```

### Kiểm tra giao diện

Sau kịch bản API, chạy bản build React trong jsdom với Testing Library, gọi backend thật qua Vite. Tạo đơn #22 cho Test UI LensHub, thiết bị Canon RF 24-70mm, nhận ngày 21/12 và gia hạn tới 22/12. Tải lại ứng dụng trong DOM thử nghiệm, xem lịch sử, trả sớm với phí hư hỏng 25.000 rồi tải lại để xem quyết toán. Trích kết quả hiển thị và kiểm tra console của môi trường này.

```text
Đã tạo đơn #22 cho Test UI LensHub.
Đã giao Canon RF 24-70mm cho Test UI LensHub · Đơn #22
Đã gia hạn đơn #22 đến 22/12/2026. Phí lần này 150.000 ₫.
Đã trả máy #22 · Phí trễ 0 ₫ · Hư hỏng 25.000 ₫ · Hoàn cọc 575.000 ₫ · Thu thêm 0 ₫
DOM integration passed. No errors or warnings.
```

Chrome headless dùng để kiểm tra bố cục danh sách tại chiều rộng 330, 390, 1.100 và 1.440 px. Các thao tác biểu mẫu kiểm bằng jsdom. Sau đó chạy ứng dụng với CSDL gốc riêng, kiểm tra qua Vite thấy 20 đơn và báo cáo 01–21/12 có 5 đơn trả, 3 đơn trễ, 60%, doanh thu 4.280.000 đồng.

## 5. Phản biện mã agent (4.4)

Các dòng dưới đây thuộc [sample-agent.diff](sample-agent.diff), xét độc lập trên dữ liệu gốc.

| STT | Đoạn mã lỗi | Hậu quả với dữ liệu mẫu | Cách sửa đúng |
|---|---|---|---|
| 1 | [Dòng 294](sample-agent.diff#L294) `rental.getExtensionCount() > MAX_EXTENSION_COUNT` | Đơn #9 đã gia hạn 2 lần. Xin dời từ 29/12 sang 30/12 vẫn lọt qua vì 2 không lớn hơn 2. Đơn bị ghi lần thứ 3, cộng sai 250.000 đồng. | Chặn khi `extensionCount >= MAX_EXTENSION_COUNT`. Trả 409 trước khi tính phí hoặc ghi lịch sử. |
| 2 | [Dòng 299](sample-agent.diff#L299) `other.getStartDate().isBefore(newEndDate)` | Gia hạn #7 từ 23/12 sang 24/12. Đơn #8 giữ cùng Sigma 35mm Art từ 24/12. So sánh nhỏ hơn bỏ sót ngày bằng nhau, hai khách cùng giữ máy ngày 24/12. | Xét giao của đoạn kín từ `oldEndDate.plusDays(1)` tới `newEndDate` với kỳ của đơn khác đang giữ máy. Điều kiện là `!otherStart.isAfter(newEndDate) && otherEnd.isAfter(oldEndDate)`. Trùng trả 409. |
| 3 | [Dòng 307](sample-agent.diff#L307) `Math.round(dailyRate * 0.8 * addedDays)` | #1 dời từ 23/12 sang 28/12. Mã giảm 20% cả 5 ngày nên thu 1.200.000, thiếu 180.000 đồng. | Tính lại từng lần. Ba ngày đầu đủ giá, hai ngày sau 80%. Với #1 thu 3 × 300.000 + 2 × 240.000 = 1.380.000 đồng. Làm tròn một lần trên tổng phí. |

## 6. Git, phạm vi sửa và build (4.5)

### Kiểm thử backend

Trong `lenshub-rental/backend` chạy `.\gradlew.bat test --console=plain`. Kết quả từ Gradle và báo cáo JUnit của `RentalFeesTest`.

```text
BUILD SUCCESSFUL in 16s
4 actionable tasks: 2 executed, 2 up-to-date
tests="16" skipped="0" failures="0" errors="0"
```

### Build frontend

Trong `lenshub-rental/frontend` chạy `npm.cmd run build` trên Windows.

```text
> lenshub-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 35 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.45 kB │ gzip:  0.33 kB
dist/assets/index-DBp3SyXa.css    6.95 kB │ gzip:  2.31 kB
dist/assets/index-BVJE4iGH.js   157.25 kB │ gzip: 50.90 kB
✓ built in 357ms
```

### Lịch sử và phạm vi thay đổi

Kết quả tại HEAD `9fbb4c9` ngay trước khi chèn phần bằng chứng Git này. Commit kế tiếp chỉ bổ sung phần này vào phiếu.

```text
$ git log --oneline
9fbb4c9 Record live API and UI results, setup instructions and three review findings
ecda4b5 Settle returned rentals and report revenue by actual return date
b13cb2a Apply tiered extension fees and persist each change with its rental
26d7beb Fix inclusive rental filters and implement pickup in Spring and React
175b81e Document LensHub rules, early returns and verification plan
8ff3067 Import original LensHub starter kit

$ git diff --stat 8ff3067 HEAD
 .gitignore                                         |   6 +
 AGENTS.md                                          |  18 ++
 README.md                                          |  58 +++++
 checks/verify.mjs                                  | 119 ++++++++++
 docs/plan.md                                       |  11 +
 docs/specification.md                              |  46 ++++
 .../com/lenshub/controller/RentalController.java   |  34 ++-
 .../com/lenshub/controller/ReportController.java   |  25 +++
 .../java/com/lenshub/dto/ExtendRentalRequest.java  |   3 +
 .../main/java/com/lenshub/dto/ReturnReport.java    |   8 +
 .../lenshub/exception/GlobalExceptionHandler.java  |   6 +
 .../java/com/lenshub/model/RentalExtension.java    |  51 +++++
 .../com/lenshub/repository/DeviceRepository.java   |   6 +
 .../repository/RentalExtensionRepository.java      |   9 +
 .../com/lenshub/repository/RentalRepository.java   |  35 ++-
 .../main/java/com/lenshub/service/RentalFees.java  |  27 +++
 .../java/com/lenshub/service/RentalService.java    | 136 +++++++++--
 .../java/com/lenshub/service/RentalFeesTest.java   |  37 +++
 lenshub-rental/frontend/index.html                 |   3 +-
 lenshub-rental/frontend/src/App.jsx                | 249 ++++++++++++---------
 lenshub-rental/frontend/src/RentalDialog.jsx       | 137 ++++++++++++
 lenshub-rental/frontend/src/ReturnReport.jsx       |  52 +++++
 lenshub-rental/frontend/src/api/rentalsApi.js      |  15 +-
 lenshub-rental/frontend/src/components.jsx         |  41 ++++
 lenshub-rental/frontend/src/styles.css             | 200 +++++++++++++----
 submission.md                                      | 208 +++++++++++++----
 26 files changed, 1327 insertions(+), 213 deletions(-)

$ git status
On branch main
nothing to commit, working tree clean
```

Các thay đổi nằm trong nghiệp vụ thuê thiết bị, giao diện, kiểm thử và tài liệu bàn giao. Không có tệp bị sửa ngoài phạm vi, `sample-agent.diff` và `database/init.sql` giữ nguyên, Git không theo dõi `.env`, dữ liệu MySQL hay thư mục sinh ra khi build.
