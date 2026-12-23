-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 05: Phân quyền người dùng theo vai trò (MySQL 8.0 RBAC)
-- Nguyên tắc: Đặc quyền tối thiểu (Least Privilege)
-- ============================================================================

USE ngoai_hang_em;

-- Tạo các vai trò (Roles)
CREATE ROLE IF NOT EXISTS
    'role_db_admin',
    'role_tournament_manager',
    'role_match_official',
    'role_ticket_clerk',
    'role_gate_staff',
    'role_reporter_readonly';

-- 1. Quản trị viên cơ sở dữ liệu (DBA): toàn quyền trên ngoai_hang_em
GRANT ALL PRIVILEGES ON ngoai_hang_em.* TO 'role_db_admin';

-- 2. Quản lý giải đấu: quản trị mùa giải, sân, đội, cầu thủ, trọng tài, lịch đấu, giá vé
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.seasons           TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.stadiums          TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.stands            TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.seats             TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.teams             TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.season_teams      TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.players           TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.season_squads     TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.referees          TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE         ON ngoai_hang_em.matches           TO 'role_tournament_manager';
GRANT SELECT, INSERT, UPDATE, DELETE ON ngoai_hang_em.match_price_tiers TO 'role_tournament_manager';
GRANT SELECT                         ON ngoai_hang_em.standings         TO 'role_tournament_manager';
GRANT SELECT                         ON ngoai_hang_em.player_suspensions TO 'role_tournament_manager';
GRANT SELECT                         ON ngoai_hang_em.player_disciplinary_summary TO 'role_tournament_manager';
GRANT SELECT                         ON ngoai_hang_em.audit_logs        TO 'role_tournament_manager';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_populate_stadium_seats  TO 'role_tournament_manager';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_reschedule_match        TO 'role_tournament_manager';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_recalculate_standings   TO 'role_tournament_manager';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_recalculate_suspensions TO 'role_tournament_manager';
GRANT SELECT ON ngoai_hang_em.vw_match_schedule_details TO 'role_tournament_manager';
GRANT SELECT ON ngoai_hang_em.vw_standings              TO 'role_tournament_manager';
GRANT SELECT ON ngoai_hang_em.vw_suspended_players      TO 'role_tournament_manager';

-- 3. Thư ký trận đấu / Tổ trọng tài: chỉ ghi diễn biến và chốt kết quả
GRANT SELECT ON ngoai_hang_em.matches                     TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.match_events                TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.season_squads               TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.players                     TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.player_disciplinary_summary TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.vw_match_schedule_details   TO 'role_match_official';
GRANT SELECT ON ngoai_hang_em.vw_suspended_players        TO 'role_match_official';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_record_match_event   TO 'role_match_official';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_confirm_match_result TO 'role_match_official';

-- 4. Nhân viên bán vé / Cổng bán vé trực tuyến: giữ ghế, tạo đơn, thanh toán, hủy/hoàn
GRANT SELECT ON ngoai_hang_em.matches           TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.stadiums          TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.stands            TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.seats             TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.match_price_tiers TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.ticket_orders     TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.tickets           TO 'role_ticket_clerk';
GRANT SELECT, INSERT, UPDATE ON ngoai_hang_em.customers TO 'role_ticket_clerk';
GRANT EXECUTE ON FUNCTION  ngoai_hang_em.fn_get_ticket_price     TO 'role_ticket_clerk';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_release_expired_holds TO 'role_ticket_clerk';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_create_ticket_order   TO 'role_ticket_clerk';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_confirm_order_payment TO 'role_ticket_clerk';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_cancel_ticket_order   TO 'role_ticket_clerk';
GRANT SELECT ON ngoai_hang_em.vw_match_schedule_details TO 'role_ticket_clerk';

-- 5. Nhân viên soát vé tại cổng: chỉ thực hiện soát mã vé và xem log soát vé của mình
GRANT SELECT ON ngoai_hang_em.ticket_checkin_logs       TO 'role_gate_staff';
GRANT SELECT ON ngoai_hang_em.vw_match_schedule_details TO 'role_gate_staff';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_checkin_ticket TO 'role_gate_staff';

-- 6. Tài khoản báo cáo / BI (chỉ đọc qua các View báo cáo)
GRANT SELECT ON ngoai_hang_em.vw_match_schedule_details TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_standings              TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_top_scorers            TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_card_statistics_players TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_card_statistics_teams  TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_suspended_players      TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_ticket_revenue_summary TO 'role_reporter_readonly';
GRANT SELECT ON ngoai_hang_em.vw_stadium_occupancy      TO 'role_reporter_readonly';
GRANT EXECUTE ON PROCEDURE ngoai_hang_em.sp_report_revenue_by_channel TO 'role_reporter_readonly';

-- ============================================================================
-- MẪU TẠO TÀI KHOẢN (MỞ COMMENT VÀ THAY MẬT KHẨU MẠNH KHI TRIỂN KHAI THỰC TẾ)
-- ============================================================================
/*
CREATE USER IF NOT EXISTS 'nhe_admin'@'%'    IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_1!';
CREATE USER IF NOT EXISTS 'nhe_manager'@'%'  IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_2!';
CREATE USER IF NOT EXISTS 'nhe_official'@'%' IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_3!';
CREATE USER IF NOT EXISTS 'nhe_clerk'@'%'    IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_4!';
CREATE USER IF NOT EXISTS 'nhe_gate'@'%'     IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_5!';
CREATE USER IF NOT EXISTS 'nhe_report'@'%'   IDENTIFIED BY 'CHANGE_ME_STRONG_PASS_6!';

GRANT 'role_db_admin'           TO 'nhe_admin'@'%';
GRANT 'role_tournament_manager' TO 'nhe_manager'@'%';
GRANT 'role_match_official'     TO 'nhe_official'@'%';
GRANT 'role_ticket_clerk'       TO 'nhe_clerk'@'%';
GRANT 'role_gate_staff'         TO 'nhe_gate'@'%';
GRANT 'role_reporter_readonly'  TO 'nhe_report'@'%';

SET DEFAULT ROLE ALL TO
    'nhe_admin'@'%', 'nhe_manager'@'%', 'nhe_official'@'%',
    'nhe_clerk'@'%', 'nhe_gate'@'%', 'nhe_report'@'%';
FLUSH PRIVILEGES;
*/
