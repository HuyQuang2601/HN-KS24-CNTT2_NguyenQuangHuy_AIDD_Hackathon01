# Đặc tả nghiệp vụ LensHub

## Quy ước chung

Ngày nghiệp vụ TODAY lấy từ LENSHUB_TODAY. Mọi ngày gửi qua API phải có dạng YYYY-MM-DD và tồn tại trên lịch. Khoảng ngày đều tính cả hai đầu. Tiền là số nguyên VND, làm tròn một lần cho từng khoản phí, từ nửa đồng làm tròn lên. Không thay đổi giá và tiền cọc trong quá trình làm bài.

Dữ liệu sai trả 400, không tìm thấy trả 404, vi phạm trạng thái hoặc lịch đặt trả 409. Thân lỗi có trường `error`. Các thao tác thành công trả 200, riêng tạo mới trả 201. Thao tác thất bại không ghi một phần dữ liệu.

## 4.1 Danh sách và nhận máy

- `GET /api/rentals` trả `rentals` tăng theo id. Kết hợp theo AND giữa status, category (CAMERA hoặc LENS) và date (startDate ≤ date ≤ endDate). Bỏ tham số khi không lọc. Sai ngày, loại hay trạng thái trả 400.
- `POST /api/rentals` giữ yêu cầu tên khách, thiết bị tồn tại, ngày bắt đầu từ TODAY, kỳ thuê 1–14 ngày, phí bằng số ngày nhân giá ngày. Hai đơn cùng thiết bị trùng nếu có ít nhất một ngày chung. Chỉ RESERVED và PICKED_UP giữ lịch.
- `POST /api/rentals/{id}/pickup` trả `rental` với trạng thái PICKED_UP. Chỉ nhận RESERVED trong kỳ thuê. Ngày đầu, ngày cuối và kỳ một ngày đều hợp lệ. Nhận lại hoặc ngoài kỳ trả 409.

## 4.2 Gia hạn

- `POST /api/rentals/{id}/extend` nhận `{"newEndDate":"YYYY-MM-DD"}`. Chỉ RESERVED hoặc PICKED_UP chưa quá hạn (endDate ≥ TODAY) và có extensionCount < 2. Vi phạm trả 409.
- Số ngày thêm n = ngày mới − ngày cũ, phải từ 1 đến 7, ngoài khoảng trả 400. Chỉ xét lịch từ ngày kế tiếp ngày kết thúc cũ tới ngày mới. Trùng cả khi đơn khác bắt đầu đúng ngày mới. Bỏ qua chính đơn đang sửa, CANCELLED và RETURNED.
- Phí từng lần bằng giá ngày × (min(n, 3) + 0,8 × max(n − 3, 0)). Mỗi lần tính lại từ bậc đầu. Giữ rentalFee, cộng phí vào extensionFee, tăng extensionCount và thay endDate. Lưu một dòng lịch sử gắn với đơn gồm ngày cũ, ngày mới, số ngày thêm, phí và TODAY.
- Kết quả gồm `rental`, `fee`, `history`. `GET /api/rentals/{id}` trả đơn và lịch sử theo thứ tự ghi. Hibernate tạo bảng khi khởi động trên CSDL gốc. Các đơn mẫu chỉ có số liệu tổng từ trước giữ nguyên tổng, không suy đoán ngày thực hiện hay tạo bản ghi giả.

## 4.3 Trả máy

`POST /api/rentals/{id}/return` chỉ nhận PICKED_UP. Bỏ thân yêu cầu hoặc bỏ damageFee thì phí hư hỏng bằng 0. Nếu cung cấp phải là số nguyên JSON không âm trong phạm vi INT của cột MySQL. Từ chối chuỗi, số lẻ, số âm và boolean bằng 400.

- Đặt d = max(0, TODAY − endDate). Phí trễ bằng min(cọc của đơn, giá ngày × (0,5 × min(d, 2) + max(d − 2, 0))). Trần cọc chỉ áp dụng cho phí trễ.
- Tổng phải thu = phí trễ + hư hỏng. Hoàn cọc = max(0, cọc − tổng phải thu), thu thêm = max(0, tổng phải thu − cọc).
- Lưu các khoản trên, returnedDate = TODAY và trạng thái RETURNED. Trả về `rental` đã cập nhật. Trả lần nữa, nhận máy hoặc gia hạn tiếp đều trả 409.

### Quyết định khi trả sớm

**Câu hỏi** — Khách trả máy trước hạn có được hoàn tiền những ngày chưa dùng không?

**Quyết định** — Cho phép trả sớm và giải phóng thiết bị ngay. Tiền hoàn cho ngày chưa dùng bằng 0. Giữ nguyên rentalFee, extensionFee và endDate đã thỏa thuận. Phí trễ bằng 0. Tiền cọc chỉ bị trừ phí hư hỏng nếu có.

**Lý do** — Cửa hàng đã giữ thiết bị cho cả kỳ và có thể đã từ chối khách khác. Giữ nguyên giá đã đặt giúp đối soát được hợp đồng với lịch sử gia hạn.

**Ca kiểm** — Với dữ liệu gốc, trả đơn #3 ngày 21/12/2026, sớm một ngày, không hư hỏng. Kỳ thuê vẫn kết thúc 22/12, tiền thuê 1.000.000, phí trễ 0, hoàn cọc 800.000, thu thêm 0. Doanh thu từ đơn này là 1.000.000.

### Báo cáo trả máy

`GET /api/reports/returns?from=YYYY-MM-DD&to=YYYY-MM-DD` yêu cầu đủ hai ngày hợp lệ, from ≤ to. Cho phép một ngày. Chỉ lấy RETURNED có returnedDate trong khoảng. Đếm số đơn trả và số đơn có returnedDate > endDate, kể cả khi phí trễ bằng 0. Tỷ lệ phần trăm làm tròn tới số nguyên gần nhất, bằng 0 nếu rỗng. Doanh thu cộng rentalFee, extensionFee, lateFee và damageFee. Không cộng tiền cọc, hoàn cọc hoặc thu thêm lần nữa.

## Ngoài phạm vi

Không thêm đăng nhập, sửa bảng giá, chức năng huỷ, cổng thanh toán, xuất báo cáo ra tệp hoặc sửa dữ liệu mẫu. Không đổi ngày nghiệp vụ để tạo ca kiểm.
