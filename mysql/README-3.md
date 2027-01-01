# Hệ Quản Trị Cơ Sở Dữ Liệu MySQL — Ngoại Hạng Em

Bộ thiết kế và triển khai cơ sở dữ liệu **MySQL 8.0.30+** (`InnoDB`, `utf8mb4_unicode_ci`) phục vụ hệ thống quản lý sự kiện bóng đá **Ngoại hạng Em**, đáp ứng đầy đủ 6 phân hệ nghiệp vụ cốt lõi:

1. **Quản lý tập trung**: Mùa giải, sân vận động, khán đài, ghế ngồi, đội bóng, cầu thủ, trọng tài, kết quả trận đấu.
2. **Lập/đổi lịch không xung đột**: Tự động chặn trùng sân, trùng thời gian (mặc định 150 phút), trùng cả 4 vị trí trọng tài và quy tắc nghỉ tối thiểu 48 giờ (2.880 phút) cho mỗi đội.
3. **Bán vé & soát vé chống bán trùng**: Hỗ trợ kênh trực tuyến (`online`) và tại quầy (`box_office`), giữ ghế 10 phút, tối đa 6 vé/đơn, khóa bi quan (`SELECT ... FOR UPDATE`) kết hợp ràng buộc duy nhất `UNIQUE(match_id, active_seat_lock)` đảm bảo không thể bán trùng ghế, soát vé bằng mã vé và lưu nhật ký cổng.
4. **Diễn biến trận đấu & cập nhật bảng xếp hạng tự động**: Ghi nhận bàn thắng (`goal`, `penalty_goal`, `own_goal`), thẻ vàng/đỏ, thay người (tối đa 5 người, tối đa 3 lượt không tính nghỉ giữa hiệp phút 45); tự động cập nhật tỷ số và bảng xếp hạng (Điểm → Hiệu số → Bàn thắng → Đối đầu).
5. **Tự động xác định cầu thủ bị treo giò**: thẻ đỏ hoặc 2 vàng trong một trận nghỉ 1 trận, tích lũy mỗi 3 thẻ vàng nghỉ 1 trận (theo `seasons`). Tự động trừ số trận đã chấp hành qua các vòng và chặn cầu thủ đang treo giò ra sân.
6. **Hệ thống báo cáo & quản trị**: Doanh thu vé theo trận/kênh, bảng xếp hạng, vua phá lưới, thống kê thẻ phạt theo cầu thủ & đội, danh sách treo giò/nguy cơ treo giò, tỷ lệ lấp đầy khán đài, phân quyền RBAC và tác vụ bảo trì định kỳ.

---

## Cấu trúc thư mục `mysql/`

| Tệp | Chức năng |
| --- | --- |
| [00_install_all.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/00_install_all.sql) | Script cài đặt toàn bộ hệ thống bằng một lệnh `SOURCE` |
| [01_schema.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/01_schema.sql) | Tạo DB `ngoai_hang_em` và 20 bảng chuẩn hóa 3NF, ràng buộc `PK/FK/UNIQUE/CHECK`, cột sinh tự động & chỉ mục |
| [02_triggers_and_functions.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/02_triggers_and_functions.sql) | 3 Stored Functions và 15 Triggers bảo vệ toàn vẹn lịch, đội hình (25/17), diễn biến, ghế vé và tự động đồng bộ tỷ số/BXH/treo giò |
| [03_procedures.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/03_procedures.sql) | 12 Stored Procedures: tạo ghế, tính BXH, tính treo giò, đổi lịch, ghi sự kiện, chốt kết quả, bán/thanh toán/hủy/giải phóng/soát vé |
| [04_views.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/04_views.sql) | 8 Views báo cáo sẵn sàng cho ứng dụng và BI |
| [05_roles_and_security.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/05_roles_and_security.sql) | Phân quyền RBAC theo 6 vai trò (DBA, Quản lý giải, Thư ký/Trọng tài, Bán vé, Soát vé, Báo cáo) |
| [06_events_maintenance.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/06_events_maintenance.sql) | MySQL Event Scheduler giải phóng ghế quá hạn giữ 10 phút (mỗi 1 phút) và audit sức khỏe hệ thống hằng ngày |
| [07_seed_data.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/07_seed_data.sql) | Dữ liệu mẫu: 1 mùa giải, 20 sân (736 ghế/sân = 14.720 ghế), 20 đội, 12 trọng tài, 360 cầu thủ, 30 trận (V1–V2 đã đấu, V3 mở bán), đơn vé và soát vé mẫu |
| [08_test_queries.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/08_test_queries.sql) | Truy vấn báo cáo mẫu và các kịch bản kiểm thử ràng buộc chặn lỗi |

---

## Sơ đồ thực thể liên kết (ERD)

```mermaid
erDiagram
    SEASONS ||--o{ SEASON_TEAMS : has
    TEAMS ||--o{ SEASON_TEAMS : joins
    STADIUMS ||--o{ STANDS : contains
    STANDS ||--o{ SEATS : contains
    STADIUMS ||--o{ TEAMS : home_of
    SEASON_TEAMS ||--o{ SEASON_SQUADS : registers
    PLAYERS ||--o{ SEASON_SQUADS : belongs_to
    SEASONS ||--o{ MATCHES : schedules
    SEASON_TEAMS ||--o{ MATCHES : plays_home_away
    STADIUMS ||--o{ MATCHES : hosts
    REFEREES ||--o{ MATCHES : officiates
    MATCHES ||--o{ MATCH_EVENTS : records
    PLAYERS ||--o{ MATCH_EVENTS : performs
    SEASON_TEAMS ||--|| STANDINGS : ranked_in
    PLAYERS ||--o{ PLAYER_DISCIPLINARY_SUMMARY : tracked_in
    PLAYERS ||--o{ PLAYER_SUSPENSIONS : sanctioned_by
    MATCHES ||--o{ MATCH_PRICE_TIERS : overrides
    STANDS ||--o{ MATCH_PRICE_TIERS : tiered_for
    CUSTOMERS ||--o{ TICKET_ORDERS : places
    MATCHES ||--o{ TICKET_ORDERS : booked_for
    TICKET_ORDERS ||--o{ TICKETS : contains
    SEATS ||--o{ TICKETS : assigned_to
    TICKETS ||--o{ TICKET_CHECKIN_LOGS : scanned_in
```

---

## Hướng dẫn cài đặt

Yêu cầu: **MySQL Server 8.0.30+** (để hỗ trợ đầy đủ `CHECK`, `WINDOW FUNCTIONS`, `ROLES`, `GENERATED STORED COLUMNS` và `JSON`).

```bash
cd "mysql"
mysql -u root -p < 00_install_all.sql
```

Bật **Event Scheduler** để tự động giải phóng ghế quá hạn giữ 10 phút:

```sql
SET GLOBAL event_scheduler = ON;
```

Chạy kiểm thử và xem báo cáo mẫu:

```bash
mysql -u root -p < 08_test_queries.sql
```

Lưu ý: `00_install_all.sql` xóa CSDL cũ rồi cài lại, đã gồm tệp 09 và 10.

---

## Cơ chế kỹ thuật nổi bật

### 1. Chống bán trùng ghế ở mức Storage Engine
Bảng `tickets` dùng cột sinh tự động `active_seat_lock`:
- Khi `ticket_status IN ('held', 'valid', 'used')` → `active_seat_lock = seat_id`
- Khi `ticket_status IN ('cancelled', 'expired', 'refunded')` → `active_seat_lock = NULL`

Kết hợp với `UNIQUE KEY uq_tickets_match_active_seat (match_id, active_seat_lock)` và giao dịch `SELECT ... FOR UPDATE` trong `sp_create_ticket_order`:
- Hai giao dịch đồng thời chọn cùng 1 ghế cho cùng 1 trận **không thể** cùng thành công.
- Khi vé hết hạn/hủy/hoàn tiền, `active_seat_lock` trở về `NULL`, cho phép bán lại ghế ngay lập tức mà vẫn giữ lịch sử vé cũ.

### 2. Chống xung đột lịch thi đấu toàn diện
Trigger `trg_matches_bi` và `trg_matches_bu` kiểm tra:
- 4 vị trí trọng tài trong cùng một trận (`main`, `ar1`, `ar2`, `fourth`) không được trùng nhau.
- Không trùng sân trong khoảng `< GREATEST(m.slot_duration_min, NEW.slot_duration_min)` (mặc định 150 phút).
- Không trùng trọng tài trên bất kỳ vai trò nào giữa 2 trận cách nhau `< 150` phút.
- Cả hai đội phải được nghỉ tối thiểu `48 giờ (2.880 phút)` giữa hai trận.

### 3. Kiến trúc không vòng lặp Trigger (tránh lỗi MySQL 1442)
- `match_events` trigger → cập nhật tỷ số trên `matches`.
- `matches` trigger → gọi `sp_recalculate_standings` (chỉ ghi `standings`) và `sp_recalculate_suspensions` (chỉ ghi `player_disciplinary_summary`, `player_suspensions`).
- Hai procedure tính toán không dùng `START TRANSACTION`/`COMMIT`/`CREATE TEMPORARY TABLE` nên chạy an toàn cả khi gọi trực tiếp lẫn khi kích hoạt qua trigger.

---

## Sao lưu & vận hành khuyến nghị

```bash
# Sao lưu đầy đủ cả schema, routines, triggers, events
mysqldump -u root -p --single-transaction --routines --triggers --events ngoai_hang_em > backup_nhe.sql

# Khôi phục dữ liệu
mysql -u root -p ngoai_hang_em < backup_nhe.sql
```

- Nên cấu hình `innodb_lock_wait_timeout = 10` và `transaction_isolation = REPEATABLE-READ` (mặc định InnoDB) cho luồng bán vé đồng thời cao.
- Trước khi triển khai môi trường thật, mở phần tạo user ở cuối [05_roles_and_security.sql](file:///Users/huy/Downloads/Ngoai%20hang%20Em/mysql/05_roles_and_security.sql) và đổi toàn bộ mật khẩu mạnh.
