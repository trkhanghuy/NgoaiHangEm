# Checklist bàn giao từ team Database (IE103)

Gửi file này cho team Database để khi họ gửi lại schema/connection là **gắn thẳng vào `server/` chạy ngay**, không phải sửa cấu trúc frontend.

## 1. Thông tin kết nối cần team DB gửi

- `DB_HOST` (ví dụ `127.0.0.1` hoặc host cloud)
- `DB_PORT` (mặc định `3306`)
- `DB_NAME` (mặc định `ngoai_hang_em`)
- `DB_USER` & `DB_PASSWORD` (không gửi qua git — điền vào `server/.env`)
- Phiên bản MySQL (**yêu cầu MySQL 8.0.16+**) và đã bật `event_scheduler = ON` chưa
- File SQL chốt cuối cùng (nếu khác bộ `mysql/00_install_all.sql` + `mysql/09_ie103_upgrade.sql` hiện có)

## 2. Hợp đồng đối tượng DB mà backend Express đang gọi

### Bảng chính
- `app_users` (`user_id`, `username`, `password_hash`, `full_name`, `email`, `role_code`, `team_id`, `referee_id`, `is_locked`, `last_login_at`, `created_at`)
- `backup_logs`
- `seasons`, `teams`, `stadiums`, `stands`, `seats`, `players`, `referees`
- `team_registrations`, `registration_players`
- `matches`, `match_lineups`, `match_events`, `match_price_tiers`
- `tickets` (có cột sinh `active_seat_lock` để chống bán trùng ghế)
- `ticket_orders`, `ticket_checkin_logs`, `audit_logs`, `notifications`

### View báo cáo
- `vw_standings`
- `vw_match_schedule_details`
- `vw_top_scorers`
- `vw_suspended_players`
- `vw_ticket_revenue_summary`
- `vw_stadium_occupancy`
- `vw_card_statistics_players`, `vw_card_statistics_teams`
- `vw_season_summary_ie103`

### Stored Procedures & Triggers
- `sp_reschedule_match(match_id, kickoff_time, stadium_id, main_ref, ar1, ar2, fourth)`
- `sp_create_ticket_order(match_id, seat_ids_json, customer_id, buyer_name, buyer_phone, sales_channel, staff, pay_immediately, OUT oid, OUT ocode, OUT tot)` *(giữ ghế 10 phút)*
- `sp_confirm_order_payment(order_id)`
- `sp_cancel_ticket_order(order_id, refund)`
- `sp_refund_ticket_ie103(ticket_id, actor, OUT refund_amount, OUT message)` *(hoàn 80% khi ≥ 24h, 100% khi hoãn/hủy)*
- `sp_checkin_ticket_ie103(ticket_code, match_id, stand_code, gate_name, staff_name, OUT ok, OUT msg)`
- `sp_record_match_event(match_id, team_id, player_id, related_player_id, event_type, minute, extra_minute, notes)`
- `sp_confirm_match_result(match_id)` *(trigger `trg_matches_au` cập nhật BXH + `sp_recalculate_suspensions_ie103`)*
- `sp_report_revenue_by_channel(season_id)`
- Trigger `trg_lineups_bi` *(chặn cầu thủ treo giò, tối đa 11 chính thức)*

*(Lưu ý: mọi lỗi nghiệp vụ nên dùng `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...'` — backend Express tự chuyển thành HTTP `400` trả thẳng lên giao diện.)*

## 3. Các bước gắn DB khi team bàn giao

```bash
# 1. Nạp file SQL của team DB vào MySQL 8.0.16+
cd "/Users/huy/Downloads/Ngoai hang Em/mysql"
mysql -u root -p < 00_install_all.sql
mysql -u root -p < 09_ie103_upgrade.sql

# 2. Cấu hình kết nối trong server/.env
cd "../server"
cp .env.example .env
npm install
npm run seed:users

# 3. Khởi động và kiểm tra
npm start
# Mở http://localhost:3000/api/health -> kỳ vọng: {"status":"ok","db":"connected"}
```

## 4. Trạng thái hiện tại
- `index.html` & `admin.html`: đang chạy chế độ demo `localStorage` để trình diễn giao diện độc lập.
- [js/api.js](js/api.js): đã dựng sẵn toàn bộ hàm gọi API khớp 1–1 với `server/src/routes/*.js`.
- `server/`: đã dựng sẵn Express + `mysql2` + JWT + RBAC + bcrypt, chỉ chờ thông tin DB trong `server/.env`.
