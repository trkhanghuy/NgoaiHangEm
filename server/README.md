# Backend Express + MySQL — Ngoại hạng Em (IE103)

API server gọn nhẹ bằng **Express.js + `mysql2`**, gọi trực tiếp các **View, Trigger và Stored Procedure** trong thư mục `../mysql/` (không dùng ORM tạo lại bảng).

## 1. Cài đặt MySQL 8.0.16+ (chỉ làm 1 lần)

```bash
cd "../mysql"
mysql -u root -p < 00_install_all.sql
mysql -u root -p < 09_ie103_upgrade.sql
```

Bật Event Scheduler để tự động giải phóng ghế quá hạn giữ 10 phút:
```sql
SET GLOBAL event_scheduler = ON;
```

## 2. Cấu hình & cài thư viện Express

```bash
cd "../server"
cp .env.example .env
# Sửa DB_USER, DB_PASSWORD, JWT_SECRET trong file .env
npm install
npm run seed:users
```

## 3. Chạy server

```bash
npm start
# hoặc tự reload khi sửa code (Node 18+):
npm run dev
```

Mở trình duyệt:
- Health check API + DB: `http://localhost:3000/api/health`
- Trang khán giả: `http://localhost:3000/index.html`
- Trang quản trị: `http://localhost:3000/admin.html`

## 4. Danh sách Endpoint chính

| Nhóm | Method & Đường dẫn | Quyền | Gọi DB |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | `SELECT 1` |
| Auth | `POST /api/auth/login` | Public | `app_users` (bcrypt + JWT) |
| Auth | `GET /api/auth/me` | Đăng nhập | JWT payload |
| Public | `GET /api/public/standings` | Public | `vw_standings` |
| Public | `GET /api/public/schedule` | Public | `vw_match_schedule_details` |
| Public | `GET /api/public/top-scorers` | Public | `vw_top_scorers` |
| Public | `GET /api/public/suspensions` | Public | `vw_suspended_players` |
| Public | `GET /api/public/matches/:id/seats` | Public | `seats` + `tickets` |
| Admin | `GET/POST/PUT /api/admin/users`, `PATCH .../lock` | `admin` | `app_users` |
| Admin | `GET /api/admin/backups` | `admin` | `backup_logs` |
| BTC | `GET/POST /api/admin/seasons` | `btc` | `seasons` |
| BTC | `GET/PATCH /api/admin/registrations/:id/review` | `btc` | `team_registrations` |
| BTC | `PUT /api/admin/matches/:id/schedule` | `btc` | `sp_reschedule_match` |
| BTC | `PUT /api/admin/matches/:id/ticket-sales` | `btc` | `matches`, `match_price_tiers` |
| NV vé | `POST /api/admin/tickets/orders` | `ticket_staff` | `sp_create_ticket_order` (giữ 10 phút) |
| NV vé | `POST /api/admin/tickets/orders/:id/pay` | `ticket_staff` | `sp_confirm_order_payment` |
| NV vé | `POST /api/admin/tickets/orders/:id/cancel` | `ticket_staff` | `sp_cancel_ticket_order` |
| NV vé | `POST /api/admin/tickets/:id/refund` | `ticket_staff` | `sp_refund_ticket_ie103` |
| NV vé | `POST /api/admin/tickets/checkin` | `ticket_staff` | `sp_checkin_ticket_ie103` |
| QLĐ | `POST /api/admin/matches/:id/lineups` | `team_manager` | `match_lineups` (`trg_lineups_bi`) |
| Giám sát | `POST /api/admin/matches/:id/events` | `official`, `btc` | `sp_record_match_event` |
| BTC | `POST /api/admin/matches/:id/confirm` | `btc` | `sp_confirm_match_result` |
| BTC | `GET /api/admin/reports/{summary,revenue,occupancy,cards}` | `btc` | `vw_season_summary_ie103`, ... |

> Mọi lỗi nghiệp vụ từ trigger/stored procedure (`SQLSTATE '45000'`) được Express tự chuyển thành HTTP `400` với `{ "error": "..." }`.
