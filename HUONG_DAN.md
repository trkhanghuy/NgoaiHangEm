# Hướng Dẫn Chạy và Làm Việc — Ngoại Hạng Em

Tài liệu này tổng hợp toàn bộ những gì đã xây dựng trong phiên làm việc, cách chạy từng phần (Web frontend đã tách module và bộ CSDL MySQL 8.0.16+), cũng như hướng dẫn phối hợp và bảo trì.

---

## 1. Tóm tắt công việc trong phiên

1. **Xây dựng bộ quản trị cơ sở dữ liệu MySQL 8.0.16+** trong thư mục [mysql/](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/README.md):
   - Chuẩn hóa 20 bảng (`InnoDB`, `utf8mb4_unicode_ci`) cho mùa giải, sân/khán đài/ghế, đội bóng, cầu thủ, trọng tài, lịch đấu, diễn biến, bảng xếp hạng, treo giò, bán vé, soát vé và audit log.
   - Ràng buộc chống xung đột lịch (sân, 4 vị trí trọng tài, nghỉ 48 giờ), giới hạn đăng ký đội hình (25 senior / 17 ngoài Home Grown), quy định thay người (5 người / 3 lượt, trừ nghỉ giữa hiệp phút 45).
   - Cơ chế chống bán trùng ghế ở mức storage engine (`active_seat_lock` + `UNIQUE(match_id, active_seat_lock)` + `SELECT ... FOR UPDATE`).
   - Tự động cập nhật tỷ số, bảng xếp hạng và án treo giò qua trigger/stored procedure không vòng lặp.
   - 8 views báo cáo, 6 vai trò RBAC, MySQL Event Scheduler giải phóng ghế giữ quá hạn 5 phút và dữ liệu mẫu 20 đội / 14.720 ghế / 30 trận (vòng 1–2 đã đấu, vòng 3 đang mở bán).
2. **Tách [index.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/index.html) thành các module CSS & JavaScript** theo namespace `window.NHE` (classic script):
   - Giữ nguyên giao diện, dữ liệu mô phỏng (`seed = 7`), khóa `localStorage` (`aurora-v1`), `san.html` và `LICENSE-san-3d.md`.
   - Chạy được cả khi mở trực tiếp bằng `file://` lẫn qua HTTP server cục bộ.

---

## 2. Cấu trúc thư mục hiện tại

```text
Ngoai hang Em/
├── index.html                  # Khung HTML chính (nạp CSS và JS theo thứ tự phụ thuộc)
├── san.html                    # Sân 3D StadiView (giữ nguyên, nhúng qua iframe)
├── LICENSE-san-3d.md           # Giấy phép PolyForm Noncommercial 1.0.0 của san.html
├── HUONG_DAN.md                # Tài liệu hướng dẫn này
├── css/
│   └── styles.css              # Toàn bộ stylesheet giao diện
├── js/
│   ├── utils.js                # Namespace window.NHE, $, money, rnd, pick, opt, esc, say
│   ├── data.js                 # Hằng số giải đấu, cầu thủ, lịch vòng tròn, sơ đồ 736 ghế
│   ├── domain.js               # Nghiệp vụ: treo giò, mô phỏng 17 vòng, tỷ số, BXH, vé, kiểm tra lịch
│   ├── state.js                # Trạng thái runtime và lưu/tải localStorage (aurora-v1)
│   ├── stadium3d.js            # Dựng sân 3D Three.js và tương tác chọn ghế
│   ├── components.js           # Thành phần UI dùng chung (mrow, standings, scorers, cart, ...)
│   ├── app.js                  # Router hash, bộ đếm giữ ghế 5 phút, event listeners & khởi động
│   └── views/
│       ├── home.js             # Tab Trang chủ
│       ├── schedule.js         # Tab Lịch và kết quả
│       ├── standings.js        # Tab Xếp hạng
│       ├── players.js          # Tab Cầu thủ
│       ├── tickets.js          # Tab Mua vé & Soát vé
│       ├── stadium.js          # Tab Sân 3D
│       └── admin.js            # Tab Quản trị & Báo cáo
└── mysql/
    ├── 00_install_all.sql      # Cài đặt toàn bộ DB bằng 1 lệnh SOURCE
    ├── 01_schema.sql           # DDL 20 bảng, PK/FK/UNIQUE/CHECK, generated columns, indexes
    ├── 02_triggers_and_functions.sql  # 3 Functions & 15 Triggers
    ├── 03_procedures.sql       # 12 Stored Procedures nghiệp vụ & giao dịch
    ├── 04_views.sql            # 8 Views báo cáo
    ├── 05_roles_and_security.sql      # 6 Roles RBAC theo đặc quyền tối thiểu
    ├── 06_events_maintenance.sql      # Event Scheduler tự giải phóng ghế & audit ngày
    ├── 07_seed_data.sql        # Dữ liệu mẫu đầy đủ
    ├── 08_test_queries.sql     # Báo cáo mẫu & kịch bản kiểm thử ràng buộc chặn lỗi
    └── README.md               # Tài liệu chi tiết thiết kế DB + sơ đồ Mermaid ERD
```

---

## 3. Cách chạy giao diện Web (Frontend)

### Cách 1: Mở trực tiếp (nhanh nhất)
Nhấp đúp vào [index.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/index.html) để mở bằng trình duyệt.
Nhờ dùng classic script (`window.NHE`) thay vì `type="module"`, toàn bộ module hoạt động bình thường trên giao thức `file://` không bị lỗi CORS.

### Cách 2: Chạy qua HTTP server cục bộ (khuyên dùng khi phát triển)
Từ thư mục gốc dự án:

```bash
cd "/Users/huy/Downloads/Ngoai hang Em"
python3 -m http.server 8000
```

Sau đó mở trình duyệt tại `http://localhost:8000`.

### Lưu ý khi dùng bản Web demo
- **Dữ liệu người dùng nhập** (kết quả mới, lịch đã đổi, vé đã mua, cầu thủ mới) lưu trong `localStorage` với khóa `aurora-v1`.
- Có thể bấm nút **Xóa dữ liệu demo đã nhập** (2 lần) trong tab **Quản trị** để đặt lại dữ liệu ban đầu.
- Cần kết nối Internet để tải font Google (`Barlow Condensed`, `Be Vietnam Pro`) và thư viện `Three.js r128` từ CDN. Nếu offline, ứng dụng vẫn chạy phần bảng/dữ liệu và hiện thông báo dự phòng thay cho sân 3D.

### Kiểm tra nhanh cú pháp JS (khi chỉnh sửa code)
```bash
cd "/Users/huy/Downloads/Ngoai hang Em"
for f in js/*.js js/views/*.js; do node --check "$f" && echo "OK: $f"; done
```

---

## 4. Cách cài đặt & chạy Cơ sở dữ liệu MySQL 8.0+

> Lưu ý: Hiện tại phần Web demo đang dùng dữ liệu mô phỏng phía trình duyệt (`localStorage`). Bộ MySQL trong `mysql/` là hệ quản trị CSDL độc lập, sẵn sàng nối với backend API (Node.js / PHP / Python / Java...).

### Yêu cầu
- **MySQL Server 8.0.16+** (bắt buộc để hỗ trợ `CHECK`, `WINDOW FUNCTIONS`, `ROLES`, `GENERATED STORED COLUMNS` và `JSON`).

### Cài đặt trên máy đã có `mysql` CLI
```bash
cd "/Users/huy/Downloads/Ngoai hang Em/mysql"
mysql -u root -p < 00_install_all.sql
```

Bật **Event Scheduler** để tự động giải phóng ghế quá hạn giữ 5 phút mỗi 1 phút:
```sql
SET GLOBAL event_scheduler = ON;
```

Chạy truy vấn báo cáo & kiểm thử soát vé:
```bash
mysql -u root -p < 08_test_queries.sql
```

### Chạy thử nhanh bằng Docker (nếu máy chưa cài MySQL)
```bash
docker run -d --name nhe-mysql \
  -e MYSQL_ROOT_PASSWORD=rootpass \
  -p 3306:3306 \
  -v "/Users/huy/Downloads/Ngoai hang Em/mysql:/scripts:ro" \
  mysql:8.0 --event-scheduler=ON
```

Chờ MySQL khởi động xong (~15–20 giây), rồi nạp schema + dữ liệu mẫu và chạy kiểm thử:
```bash
docker exec -i nhe-mysql sh -c 'cd /scripts && mysql -u root -prootpass < 00_install_all.sql'
docker exec -i nhe-mysql sh -c 'cd /scripts && mysql -u root -prootpass < 08_test_queries.sql'
```

### Kiểm thử các ràng buộc chặn lỗi
Mở [08_test_queries.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/08_test_queries.sql), ở **PHẦN C** bỏ comment từng khối để xác minh MySQL tự chặn:
- `[TEST 1]` Xung đột sân vận động (< 150 phút)
- `[TEST 2]` Xung đột trọng tài (< 150 phút)
- `[TEST 3]` Đội chưa đủ 48 giờ nghỉ (< 2.880 phút)
- `[TEST 4]` Bán trùng ghế đã bán/đang giữ
- `[TEST 5]` Mua quá 6 vé trong một đơn hàng
- `[TEST 6]` Ghi sự kiện cho cầu thủ đang bị treo giò (`player_id = 95`, CHE #5)
- `[TEST 7]` Giải phóng ghế hết hạn giữ 5 phút

### Sao lưu & khôi phục
```bash
# Sao lưu đầy đủ (bảng, dữ liệu, procedure, function, trigger, event)
mysqldump -u root -p --single-transaction --routines --triggers --events ngoai_hang_em > backup_nhe.sql

# Khôi phục
mysql -u root -p ngoai_hang_em < backup_nhe.sql
```

---

## 5. Cách làm việc & mở rộng dự án

### A. Làm việc với Frontend (phối hợp nhóm theo tab)
- Mỗi thành viên có thể sửa trực tiếp 1 tệp trong `js/views/` mà ít bị xung đột git:
  - Trang chủ → [js/views/home.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/home.js)
  - Lịch và kết quả → [js/views/schedule.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/schedule.js)
  - Bảng xếp hạng → [js/views/standings.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/standings.js)
  - Cầu thủ → [js/views/players.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/players.js)
  - Mua vé & Soát vé → [js/views/tickets.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/tickets.js)
  - Sân 3D → [js/views/stadium.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/stadium.js)
  - Quản trị & Báo cáo → [js/views/admin.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/views/admin.js)
- **Thứ tự nạp script trong [index.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/index.html) phải giữ đúng**:
  `three.min.js` → `utils.js` → `data.js` → `domain.js` → `state.js` → `stadium3d.js` → `components.js` → `views/*.js` → `app.js`.
- **Khi thêm tab mới**:
  1. Thêm khóa/tiêu đề vào `TABS` trong [js/data.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/data.js).
  2. Tạo tệp `js/views/<ten-tab>.js` đăng ký `app.views["<key>"] = function () { ... };`.
  3. Chèn `<script src="js/views/<ten-tab>.js"></script>` trước `js/app.js` trong [index.html](file:///Users/huy/Downloads/Ngoai%20hang%20Em/index.html).
  4. Nếu có nút/bộ lọc mới, thêm xử lý sự kiện trong [js/app.js](file:///Users/huy/Downloads/Ngoai%20hang%20Em/js/app.js).
- **Không sửa `san.html`** nếu không kiểm tra giấy phép [LICENSE-san-3d.md](file:///Users/huy/Downloads/Ngoai%20hang%20Em/LICENSE-san-3d.md) (PolyForm Noncommercial 1.0.0).

### B. Làm việc với MySQL
- **Sửa cấu trúc bảng**: Cập nhật [01_schema.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/01_schema.sql) và kiểm tra lại ảnh hưởng tới trigger (`02_`), procedure (`03_`), view (`04_`), quyền (`05_`) và seed (`07_`).
- **Không phá vỡ DAG Trigger** (tránh lỗi MySQL `1442`):
  - `match_events` trigger được phép cập nhật `matches`.
  - `matches` trigger gọi `sp_recalculate_standings` và `sp_recalculate_suspensions` (chỉ ghi vào `standings`, `player_disciplinary_summary`, `player_suspensions`; không ghi ngược lại `matches` hay `match_events`, và không dùng `START TRANSACTION`/`COMMIT`/`CREATE TEMPORARY TABLE`).
- **Giới hạn `MESSAGE_TEXT`**: Khi viết `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...'`, giữ chuỗi ngắn dưới **128 byte UTF-8** (tiếng Việt có dấu tốn 2–3 byte/ký tự).
- **Bảo mật trước khi triển khai thật**: Mở comment phần `CREATE USER` ở cuối [05_roles_and_security.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/05_roles_and_security.sql) và thay toàn bộ mật khẩu mẫu bằng mật khẩu mạnh.

### C. Kết nối Frontend với MySQL (gợi ý bước tiếp theo)
Nếu muốn chuyển từ `localStorage` sang dữ liệu thật, xây dựng một backend API (ví dụ Express/Fastify hoặc FastAPI) gọi trực tiếp vào các procedure/view đã có:
- `GET /api/schedule` → `vw_match_schedule_details`
- `GET /api/standings` → `vw_standings`
- `GET /api/top-scorers` → `vw_top_scorers`
- `GET /api/suspensions` → `vw_suspended_players`
- `POST /api/tickets/orders` → `CALL sp_create_ticket_order(...)`
- `POST /api/tickets/checkin` → `CALL sp_checkin_ticket(...)`
- `POST /api/matches/:id/events` → `CALL sp_record_match_event(...)`
- `POST /api/matches/:id/confirm` → `CALL sp_confirm_match_result(...)`
- `PUT /api/matches/:id/schedule` → `CALL sp_reschedule_match(...)`
- `GET /api/reports/revenue` → `vw_ticket_revenue_summary` & `CALL sp_report_revenue_by_channel(...)`
- `GET /api/reports/occupancy` → `vw_stadium_occupancy`

---

## 6. Trạng thái kiểm chứng trong phiên này

| Hạng mục | Đã kiểm tra | Ghi chú |
| --- | --- | --- |
| Frontend JS (14 tệp) | ✅ `node --check` 14/14 đạt | Đã smoke test render cả 7 tab, xung đột lịch, chọn ghế → mua vé → soát vé → chặn vé dùng lại trong Node VM |
| Giao diện thực trên trình duyệt | ⏳ Chưa mở trình duyệt | Bạn hãy mở `index.html` để kiểm tra hiển thị 3D thực tế |
| Bộ SQL MySQL (9 tệp) | ✅ Kiểm tra tĩnh bằng Python | Đã kiểm tra ngoặc/nháy, chữ ký `CALL`, độ dài `MESSAGE_TEXT` ≤ 107 byte, quyền RBAC, xung đột 30 trận mẫu và logic treo giò vòng 1–2 |
| Chạy trên MySQL Server thật | ⏳ Chưa thực thi | Máy hiện chưa có `mysql` CLI và sandbox không truy cập được Docker; cần chạy `00_install_all.sql` và `08_test_queries.sql` trên MySQL 8.0.16+ để xác minh cuối cùng |
