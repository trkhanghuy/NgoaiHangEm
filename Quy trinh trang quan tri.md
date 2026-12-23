# Quy trình trang quản trị

Hệ thống quản lý sự kiện bóng đá (đồ án IE103)

## 1. Phân quyền

| Màn hình | Admin | BTC | Quản lý đội | Trọng tài / Giám sát | NV vé |
|---|:-:|:-:|:-:|:-:|:-:|
| Tài khoản, phân quyền, sao lưu | ✔ | | | | |
| Mùa giải, duyệt hồ sơ | | ✔ | | | |
| Đăng ký đội, đội hình | | Duyệt | ✔ | | |
| Lịch thi đấu, trọng tài | | ✔ | | | |
| Mở bán vé | | ✔ | | | |
| Bán vé tại quầy, soát vé | | | | | ✔ |
| Diễn biến trận | | Xác nhận | | ✔ | |
| Báo cáo | | ✔ | | | |

Khán giả dùng trang công khai, không vào trang quản trị.

**Đăng nhập (đề xuất):** nhập tài khoản và mật khẩu, hệ thống kiểm tra vai trò rồi chỉ hiển thị menu được phép.

## 2. Quản trị hệ thống (đề xuất)

File mô tả chỉ nêu vai trò Admin, các bước dưới đây là đề xuất thêm.

1. **Tạo tài khoản:** nhập thông tin, gán vai trò. Tên đăng nhập không được trùng.
2. **Khóa hoặc mở tài khoản:** không xóa hẳn, để giữ lịch sử thao tác.
3. **Sao lưu:** đặt lịch tự động hằng ngày, cho phép sao lưu thủ công.
4. **Phục hồi:** chọn bản sao lưu, xác nhận hai lần, ghi nhật ký.

## 3. QT1: Tạo mùa giải và duyệt đội

1. BTC tạo mùa giải: tên, thời gian, thể thức, số đội tối đa, số cầu thủ tối thiểu và tối đa, độ tuổi. Trạng thái: **Đang mở đăng ký**.
2. Quản lý đội nộp hồ sơ: đội, sân nhà, huấn luyện viên, danh sách cầu thủ. Trạng thái: **Chờ duyệt**.
3. Hệ thống kiểm tra:
   - Số cầu thủ nằm trong giới hạn
   - Số áo không trùng trong đội
   - Cầu thủ không thuộc hai đội trong cùng mùa
   - Đúng độ tuổi
4. BTC duyệt. Không đạt thì ghi lý do và **Trả về**.
5. Đội được duyệt chuyển sang **Chính thức tham gia**.

## 4. QT2: Lập lịch và phân công trọng tài

1. BTC chốt danh sách đội, bấm **Sinh lịch**. Kết quả là lịch nháp.
2. BTC gán vòng, ngày giờ, sân. Trạng thái trận: **Đã lên lịch**.
3. Hệ thống kiểm tra xung đột:
   - Sân không trùng giờ
   - Một đội không đá hai trận cùng ngày
   - Đội nghỉ ít nhất 2 ngày giữa hai trận
4. BTC phân công trọng tài chính, hai trợ lý và giám sát. Không xếp trùng giờ. Nếu điều lệ quy định, không bắt đội cùng địa phương.
5. BTC **Công bố lịch**. Khi hoãn hoặc đổi giờ, kiểm tra lại xung đột rồi gửi thông báo.

## 5. QT3 và QT4: Vé

**Mở bán (BTC)**
1. Chọn trận, đặt giá theo khu ghế.
2. Đặt thời gian mở và đóng bán. Trạng thái: **Đang mở bán vé**.

**Bán tại quầy (NV vé)**
1. Chọn trận và ghế trống.
2. Hệ thống giữ ghế 10 phút (**Đang giữ**).
3. Thu tiền. Thành công thì xuất vé có mã QR (**Đã bán**). Thất bại hoặc hết giờ thì ghế về **Trống**.

**Hủy và hoàn vé**
- Khách được hủy trước giờ đá ít nhất 24 giờ, hoàn tiền theo chính sách.
- Trận hủy hoặc hoãn: hoàn tiền hoặc chuyển vé sang ngày mới.

**Soát vé (NV vé)**
1. Quét mã QR.
2. Kiểm tra: vé tồn tại, đúng trận, đúng cổng hoặc khán đài, chưa sử dụng.
3. Hợp lệ thì cho vào và đánh dấu **Đã sử dụng**. Không hợp lệ thì từ chối và báo lý do.

## 6. QT5: Ghi nhận kết quả

1. Quản lý đội nộp đội hình (11 chính thức và dự bị). Hệ thống chặn cầu thủ đang bị treo giò.
2. Giám sát ghi sự kiện: bàn thắng (cầu thủ, phút, phản lưới), thẻ vàng, thẻ đỏ, thay người. Trạng thái: **Đang diễn ra**.
3. Giám sát nhập tỉ số, BTC xác nhận. Trạng thái: **Đã kết thúc**.
4. Hệ thống cập nhật bảng xếp hạng (thắng 3, hòa 1, thua 0; hiệu số; bàn thắng) và danh sách ghi bàn.
5. Hệ thống xử lý kỷ luật:
   - Thẻ đỏ: nghỉ trận kế tiếp
   - Tích lũy 3 thẻ vàng: nghỉ 1 trận

## 7. QT6: Tổng kết mùa giải

1. BTC chốt bảng xếp hạng khi mọi trận đã kết thúc.
2. Hệ thống xác định vô địch, á quân, vua phá lưới, đội fair-play.
3. BTC xuất báo cáo: doanh thu vé, số khán giả, tỷ lệ lấp đầy, thống kê thẻ phạt.
4. Hệ thống lưu trữ dữ liệu. Trạng thái mùa giải: **Đã kết thúc**.

## 8. Luồng tổng quát

```mermaid
flowchart LR
  A[Tạo mùa giải] --> B[Duyệt đội]
  B --> C[Lập lịch và trọng tài]
  C --> D[Mở bán vé]
  D --> E[Soát vé]
  E --> F[Ghi diễn biến]
  F --> G[Xác nhận kết quả]
  G --> H[Cập nhật BXH và treo giò]
  H --> I[Tổng kết mùa]
```

## 9. Ràng buộc gợi ý cài bằng trigger

| Ràng buộc | Thời điểm kiểm tra |
|---|---|
| Không bán trùng ghế trong một trận | Khi tạo vé |
| Không dùng lại vé đã soát | Khi soát vé |
| Không trùng lịch sân, trọng tài | Khi thêm hoặc sửa trận |
| Cầu thủ treo giò không vào đội hình | Khi nộp đội hình |
| Cập nhật bảng xếp hạng | Khi xác nhận kết quả |
| Tạo án treo giò | Khi xác nhận kết quả |
