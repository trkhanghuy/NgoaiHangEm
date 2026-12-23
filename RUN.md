# Hướng dẫn chạy dự án — Ngoại hạng Em (IE103)

Tài liệu chạy nhanh cho **3 phần** của dự án:
1. **Trang công khai cho khán giả** (`index.html`)
2. **Trang quản trị IE103 theo quy trình QT1 → QT6** (`admin.html`)
3. **Cơ sở dữ liệu MySQL 8.0.16+** (`mysql/` kèm bản nâng cấp `09_ie103_upgrade.sql`)

---

## 1. Chạy giao diện Web (`index.html` & `admin.html`)

### Cách 1: Chạy qua HTTP server cục bộ (khuyên dùng)
```bash
cd "/Users/huy/Downloads/Ngoai hang Em"
python3 -m http.server 8000
```

Mở trình duyệt:
- **Trang khán giả (công khai):** `http://localhost:8000/index.html`
- **Trang quản trị IE103:** `http://localhost:8000/admin.html`

> Để dừng server, nhấn `Ctrl + C` trong terminal.

### Cách 2: Mở trực tiếp không cần server
Nhấp đúp vào [index.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/index.html) hoặc [admin.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/admin.html) — cả hai đều dùng classic script nên chạy trực tiếp được trên `file://`.

---

## 2. Tài khoản đăng nhập nhanh (`admin.html`)

Mật khẩu demo chung cho tất cả tài khoản: **`123`** *(hoặc bấm trực tiếp nút đăng nhập nhanh trên màn hình login)*.

| Tên đăng nhập | Vai trò | Màn hình được phép |
| --- | --- | --- |
| `admin` | Admin hệ thống | Tài khoản, khóa/mở tài khoản, sao lưu tự động/thủ công, phục hồi (xác nhận 2 lần) |
| `btc` | Ban tổ chức (BTC) | Mùa giải & Duyệt đội (QT1), Lịch & Trọng tài (QT2), Mở bán vé (QT3), Xác nhận kết quả (QT5), Báo cáo & Tổng kết (QT6) |
| `qly_ars` | Quản lý đội (Arsenal) | Đăng ký đội/cầu thủ (QT1), Nộp đội hình 11 chính + dự bị (QT5) |
| `qly_che` | Quản lý đội (Chelsea) | Đăng ký đội/cầu thủ (QT1), Nộp đội hình (thấy sẵn cầu thủ #17 bị treo giò từ V1) |
| `giamsat` | Trọng tài / Giám sát | Ghi bàn, phản lưới, thẻ vàng/đỏ, thay người và gửi tỷ số (QT5) |
| `nvve` | Nhân viên vé | Giữ ghế 10 phút, thu tiền xuất mã QR, hủy/hoàn vé ≥ 24h, soát vé theo cổng/khán đài (QT3–QT4) |

### Kịch bản chạy thử nhanh theo đúng quy trình IE103
1. **`admin`** → tạo bản sao lưu thủ công, thử khóa/mở 1 tài khoản.
2. **`btc`** → mục **Mùa giải & Duyệt đội** → bấm **Duyệt** đội *Manchester United* đang chờ duyệt.
3. **`btc`** → mục **Lịch & Trọng tài** → bấm **Sinh lịch nháp** → thử sửa trùng giờ/trùng sân để xem hệ thống chặn → bấm **Công bố toàn bộ lịch**.
4. **`qly_che`** → mục **Đội & Đội hình** → kiểm tra cầu thủ dính thẻ đỏ ở Vòng 1 bị khóa không cho chọn vào đội hình Vòng 2.
5. **`btc`** → mục **Mở bán vé** → đặt giá theo khu Bắc/Nam/Đông/Tây và bật mở bán.
6. **`nvve`** → mục **Bán vé & Soát vé** → chọn ghế trống → **Giữ ghế 10 phút** → **Thu tiền & Xuất QR** → thử soát đúng/sai cổng/dùng lại mã vé (ví dụ vé mẫu `NHE-M3-T-1-1` trận V2 Chelsea vs Liverpool, cổng **T**).
7. **`giamsat`** → mục **Diễn biến & Kết quả** → ghi bàn/thẻ → **Giám sát gửi tỷ số chờ xác nhận**.
8. **`btc`** → mục **Diễn biến & Kết quả** → **BTC xác nhận kết quả** → qua **Báo cáo & Tổng kết** xem BXH, Vô địch, Á quân, Vua phá lưới, Đội Fair-Play và xuất CSV.

### Đặt lại dữ liệu demo trình duyệt
Mở DevTools (`F12` → Console) và chạy:
```js
localStorage.removeItem('nhe-ie103-admin-v1');
localStorage.removeItem('nhe-ie103-session-v1');
location.reload();
```
*(Nếu muốn reset riêng trang khán giả `index.html`, xóa khóa `'aurora-v1'` hoặc bấm 2 lần nút **Xóa dữ liệu demo đã nhập** trong tab Quản trị của `index.html`.)*

---

## 3. Chạy Cơ sở dữ liệu MySQL 8.0.16+

### Cách 1: Dùng `mysql` CLI đã cài sẵn
```bash
cd "/Users/huy/Downloads/Ngoai hang Em/mysql"
mysql -u root -p < 00_install_all.sql
mysql -u root -p < 09_ie103_upgrade.sql
```

Bật **Event Scheduler** (tự giải phóng ghế giữ quá hạn):
```sql
SET GLOBAL event_scheduler = ON;
```

Chạy truy vấn báo cáo & kiểm thử:
```bash
mysql -u root -p < 08_test_queries.sql
```

Xem view tổng kết mùa giải IE103:
```sql
USE ngoai_hang_em;
SELECT * FROM vw_season_summary_ie103;
```

### Cách 2: Chạy bằng Docker (nếu máy chưa cài MySQL)
```bash
docker run -d --name nhe-mysql \
  -e MYSQL_ROOT_PASSWORD=rootpass \
  -p 3306:3306 \
  -v "/Users/huy/Downloads/Ngoai hang Em/mysql:/scripts:ro" \
  mysql:8.0 --event-scheduler=ON
```

Chờ ~15–20 giây cho MySQL sẵn sàng rồi nạp toàn bộ script:
```bash
docker exec -i nhe-mysql sh -c 'cd /scripts && mysql -u root -prootpass < 00_install_all.sql'
docker exec -i nhe-mysql sh -c 'cd /scripts && mysql -u root -prootpass < 09_ie103_upgrade.sql'
docker exec -i nhe-mysql sh -c 'cd /scripts && mysql -u root -prootpass < 08_test_queries.sql'
```

*(Dừng / xóa container khi không dùng nữa: `docker stop nhe-mysql && docker rm nhe-mysql`.)*

---

## 4. Kiểm tra cú pháp code nhanh (Node.js)

```bash
cd "/Users/huy/Downloads/Ngoai hang Em"
for f in js/admin/*.js js/admin/views/*.js; do node --check "$f" && echo "OK: $f"; done
```

---

## 5. Khắc phục lỗi thường gặp

| Vấn đề | Cách xử lý |
| --- | --- |
| Đăng nhập báo tài khoản bị khóa | Đăng nhập bằng `admin` → mục **Tài khoản & Sao lưu** → bấm **Mở khóa** |
| Không thấy nút **Giữ ghế 10 phút** bấm được | Phải chọn ít nhất 1 ghế trống và trận đó phải đang bật **Đang mở bán vé** (do `btc` cấu hình) |
| Không soát được vé dù mã đúng | Kiểm tra **đúng trận đấu** đang chọn và **đúng cổng / khán đài** (B/N/D/T) |
| MySQL lỗi `CHECK` / `WINDOW` / `ROLE` | Đảm bảo dùng **MySQL 8.0.16+** |
| Không hiển thị sân 3D / font trên `index.html` | Cần mạng Internet để tải Google Fonts và Three.js CDN |
