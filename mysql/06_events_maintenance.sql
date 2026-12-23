-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 06: Tác vụ bảo trì định kỳ (MySQL Event Scheduler)
-- ============================================================================

USE ngoai_hang_em;

-- Yêu cầu quyền SUPER hoặc EVENT_SCHEDULER để bật global event scheduler:
-- SET GLOBAL event_scheduler = ON;
-- Hoặc cấu hình cố định trong my.cnf: event_scheduler=ON

DROP EVENT IF EXISTS evt_release_expired_seat_holds;
DROP EVENT IF EXISTS evt_daily_health_audit;

DELIMITER $$

-- 1. Mỗi phút tự động giải phóng các ghế đang giữ quá thời hạn 5 phút
CREATE EVENT evt_release_expired_seat_holds
    ON SCHEDULE EVERY 1 MINUTE
    STARTS CURRENT_TIMESTAMP
    DO
BEGIN
    CALL sp_release_expired_holds();
END $$

-- 2. Hằng ngày lúc 03:00 sáng ghi log thống kê sức khỏe dữ liệu vào audit_logs
CREATE EVENT evt_daily_health_audit
    ON SCHEDULE EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE, '03:00:00') + INTERVAL 1 DAY)
    DO
BEGIN
    INSERT INTO audit_logs (table_name, action_type, record_key, actor, new_data)
    SELECT
        'system_health',
        'SYSTEM',
        DATE_FORMAT(NOW(), '%Y-%m-%d'),
        'evt_daily_health_audit',
        JSON_OBJECT(
            'matches_total',    (SELECT COUNT(*) FROM matches),
            'matches_finished', (SELECT COUNT(*) FROM matches WHERE status = 'finished'),
            'tickets_valid',    (SELECT COUNT(*) FROM tickets WHERE ticket_status = 'valid'),
            'tickets_used',     (SELECT COUNT(*) FROM tickets WHERE ticket_status = 'used'),
            'tickets_held',     (SELECT COUNT(*) FROM tickets WHERE ticket_status = 'held'),
            'active_bans',      (SELECT COUNT(*) FROM player_disciplinary_summary WHERE remaining_ban_matches > 0)
        );
END $$

DELIMITER ;
