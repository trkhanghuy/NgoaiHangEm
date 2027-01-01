-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM (ĐỒ ÁN IE103)
-- Tệp 09: Bổ sung/Nâng cấp CSDL bám sát "Quy trinh trang quan tri.md"
-- Chạy SAU khi đã cài đặt 00_install_all.sql:
--   mysql -u root -p < 09_ie103_upgrade.sql
-- ============================================================================

USE ngoai_hang_em;

-- ============================================================================
-- 1. MỞ RỘNG BẢNG SEASONS (QT1 & QT6): Thể thức, giới hạn đội/cầu thủ/độ tuổi,
--    luật kỷ luật IE103 (mặc định: đỏ=1, 3 vàng=1), cấm trọng tài cùng địa phương
-- ============================================================================

ALTER TABLE seasons
    MODIFY COLUMN status ENUM('registration_open', 'upcoming', 'ongoing', 'completed')
        NOT NULL DEFAULT 'registration_open',
    ADD COLUMN format_type ENUM('round_robin_2', 'round_robin_1', 'knockout', 'group_knockout')
        NOT NULL DEFAULT 'round_robin_2' AFTER total_rounds,
    ADD COLUMN max_teams TINYINT UNSIGNED NOT NULL DEFAULT 20 AFTER format_type,
    ADD COLUMN min_players TINYINT UNSIGNED NOT NULL DEFAULT 11 AFTER max_teams,
    ADD COLUMN max_players TINYINT UNSIGNED NOT NULL DEFAULT 25 AFTER min_players,
    ADD COLUMN min_age TINYINT UNSIGNED NOT NULL DEFAULT 16 AFTER max_players,
    ADD COLUMN max_age TINYINT UNSIGNED NOT NULL DEFAULT 45 AFTER min_age,
    ADD COLUMN allow_same_city_ref TINYINT(1) NOT NULL DEFAULT 1 AFTER max_age,
    ADD COLUMN yellow_ban_threshold TINYINT UNSIGNED NOT NULL DEFAULT 3 AFTER allow_same_city_ref,
    ADD COLUMN red_ban_matches TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER yellow_ban_threshold;

-- Bổ sung địa phương cho trọng tài để kiểm tra điều lệ "không bắt đội cùng địa phương"
ALTER TABLE referees
    ADD COLUMN city VARCHAR(80) NULL AFTER license_level;

-- Mở rộng bảng matches (QT2, QT3, QT5): lịch nháp/công bố, giờ mở/đóng bán vé,
-- trạng thái chờ BTC xác nhận kết quả
ALTER TABLE matches
    MODIFY COLUMN status ENUM('draft', 'scheduled', 'live', 'submitted', 'finished', 'postponed', 'cancelled')
        NOT NULL DEFAULT 'scheduled',
    ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 0 AFTER status,
    ADD COLUMN sales_open_at DATETIME NULL AFTER ticket_sales_open,
    ADD COLUMN sales_close_at DATETIME NULL AFTER sales_open_at,
    ADD COLUMN submitted_by VARCHAR(80) NULL AFTER notes,
    ADD COLUMN confirmed_by VARCHAR(80) NULL AFTER submitted_by,
    ADD COLUMN confirmed_at DATETIME NULL AFTER confirmed_by;

-- Cập nhật các trận cũ đã có thành đã công bố
UPDATE matches SET is_published = 1 WHERE status IN ('scheduled', 'live', 'finished');

-- ============================================================================
-- 2. BẢNG TÀI KHOẢN & PHÂN QUYỀN ỨNG DỤNG (ADMIN) — KHÓA/MỞ, KHÔNG XÓA HẲN
-- ============================================================================

CREATE TABLE IF NOT EXISTS app_users (
    user_id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username       VARCHAR(50) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    full_name      VARCHAR(120) NOT NULL,
    email          VARCHAR(120) NULL,
    role_code      ENUM('admin', 'btc', 'team_manager', 'official', 'ticket_staff') NOT NULL,
    team_id        INT UNSIGNED NULL COMMENT 'Gắn với đội nếu role_code = team_manager',
    referee_id     INT UNSIGNED NULL COMMENT 'Gắn với trọng tài nếu role_code = official',
    is_locked      TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = đã khóa, giữ nguyên lịch sử thao tác',
    last_login_at  DATETIME NULL,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_app_users_username UNIQUE (username),
    CONSTRAINT fk_app_users_team FOREIGN KEY (team_id) REFERENCES teams (team_id) ON DELETE SET NULL,
    CONSTRAINT fk_app_users_ref FOREIGN KEY (referee_id) REFERENCES referees (referee_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Tài khoản đăng nhập trang quản trị IE103';

-- ============================================================================
-- 3. BẢNG SAO LƯU & PHỤC HỒI (ADMIN)
-- ============================================================================

CREATE TABLE IF NOT EXISTS backup_logs (
    backup_id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    backup_name    VARCHAR(120) NOT NULL,
    backup_type    ENUM('auto_daily', 'manual') NOT NULL,
    file_path      VARCHAR(255) NOT NULL,
    size_bytes     BIGINT UNSIGNED NOT NULL DEFAULT 0,
    checksum_sha256 VARCHAR(64) NULL,
    status         ENUM('completed', 'failed', 'restored') NOT NULL DEFAULT 'completed',
    created_by     VARCHAR(80) NOT NULL,
    restored_by    VARCHAR(80) NULL,
    restored_at    DATETIME NULL,
    notes          VARCHAR(255) NULL,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Lịch sử sao lưu và phục hồi (yêu cầu xác nhận 2 lần)';

-- ============================================================================
-- 4. BẢNG HỒ SƠ ĐĂNG KÝ ĐỘI & DUYỆT HỒ SƠ (QT1)
-- ============================================================================

CREATE TABLE IF NOT EXISTS team_registrations (
    registration_id  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    season_id        INT UNSIGNED NOT NULL,
    team_id          INT UNSIGNED NOT NULL,
    home_stadium_id  INT UNSIGNED NOT NULL,
    coach_name       VARCHAR(120) NOT NULL,
    submitted_by     BIGINT UNSIGNED NULL,
    status           ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    rejection_reason VARCHAR(255) NULL,
    reviewed_by      BIGINT UNSIGNED NULL,
    reviewed_at      DATETIME NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_team_reg_season UNIQUE (season_id, team_id),
    CONSTRAINT fk_reg_season FOREIGN KEY (season_id) REFERENCES seasons (season_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reg_team FOREIGN KEY (team_id) REFERENCES teams (team_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reg_stadium FOREIGN KEY (home_stadium_id) REFERENCES stadiums (stadium_id) ON DELETE RESTRICT,
    CONSTRAINT fk_reg_sub FOREIGN KEY (submitted_by) REFERENCES app_users (user_id) ON DELETE SET NULL,
    CONSTRAINT fk_reg_rev FOREIGN KEY (reviewed_by) REFERENCES app_users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Hồ sơ đăng ký tham gia mùa giải (Chờ duyệt / Đã duyệt / Trả về)';

CREATE TABLE IF NOT EXISTS registration_players (
    reg_player_id    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    registration_id  BIGINT UNSIGNED NOT NULL,
    season_id        INT UNSIGNED NOT NULL,
    player_id        INT UNSIGNED NOT NULL,
    shirt_number     TINYINT UNSIGNED NOT NULL,
    CONSTRAINT uq_reg_player_shirt UNIQUE (registration_id, shirt_number),
    CONSTRAINT uq_reg_season_player UNIQUE (season_id, player_id),
    CONSTRAINT chk_reg_shirt CHECK (shirt_number BETWEEN 1 AND 99),
    CONSTRAINT fk_regp_reg FOREIGN KEY (registration_id) REFERENCES team_registrations (registration_id) ON DELETE CASCADE,
    CONSTRAINT fk_regp_season FOREIGN KEY (season_id) REFERENCES seasons (season_id) ON DELETE RESTRICT,
    CONSTRAINT fk_regp_player FOREIGN KEY (player_id) REFERENCES players (player_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh sách cầu thủ trong hồ sơ đăng ký (chống trùng số áo & trùng 2 đội cùng mùa)';

-- ============================================================================
-- 5. BẢNG ĐỘI HÌNH RA SÂN (QT5): 11 CHÍNH THỨC + DỰ BỊ (CHẶN TREO GIÒ)
-- ============================================================================

CREATE TABLE IF NOT EXISTS match_lineups (
    lineup_id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    match_id         BIGINT UNSIGNED NOT NULL,
    team_id          INT UNSIGNED NOT NULL,
    player_id        INT UNSIGNED NOT NULL,
    lineup_role      ENUM('starter', 'substitute') NOT NULL,
    submitted_by     VARCHAR(80) NULL,
    submitted_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_lineup_match_player UNIQUE (match_id, player_id),
    CONSTRAINT fk_lineup_match FOREIGN KEY (match_id) REFERENCES matches (match_id) ON DELETE CASCADE,
    CONSTRAINT fk_lineup_team FOREIGN KEY (team_id) REFERENCES teams (team_id) ON DELETE RESTRICT,
    CONSTRAINT fk_lineup_player FOREIGN KEY (player_id) REFERENCES players (player_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Đội hình trận đấu: tối đa 11 chính thức + dự bị, cấm cầu thủ treo giò';

-- ============================================================================
-- 6. BẢNG THÔNG BÁO ĐỔI LỊCH / HOÃN TRẬN / DUYỆT HỒ SƠ (QT1 & QT2)
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
    notification_id  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    target_role      ENUM('all', 'admin', 'btc', 'team_manager', 'official', 'ticket_staff') NOT NULL DEFAULT 'all',
    target_team_id   INT UNSIGNED NULL,
    title            VARCHAR(150) NOT NULL,
    body             TEXT NOT NULL,
    ref_match_id     BIGINT UNSIGNED NULL,
    created_by       VARCHAR(80) NOT NULL DEFAULT 'system',
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_team FOREIGN KEY (target_team_id) REFERENCES teams (team_id) ON DELETE SET NULL,
    CONSTRAINT fk_notif_match FOREIGN KEY (ref_match_id) REFERENCES matches (match_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Thông báo khi công bố lịch, đổi giờ/hoãn trận hoặc duyệt hồ sơ';

-- ============================================================================
-- 7. TRIGGER IE103 BỔ SUNG:
--    - Chặn cầu thủ đang bị treo giò khi nộp đội hình (match_lineups)
--    - Giới hạn tối đa 11 cầu thủ chính thức
--    - Kiểm tra quy tắc hoàn vé >= 24h trước giờ đá
-- ============================================================================

DELIMITER $$

DROP TRIGGER IF EXISTS trg_lineups_bi $$
DROP PROCEDURE IF EXISTS sp_refund_ticket_ie103 $$
DROP PROCEDURE IF EXISTS sp_checkin_ticket_ie103 $$
DROP PROCEDURE IF EXISTS sp_recalculate_suspensions_ie103 $$

CREATE TRIGGER trg_lineups_bi
BEFORE INSERT ON match_lineups
FOR EACH ROW
BEGIN
    DECLARE v_season_id   INT UNSIGNED;
    DECLARE v_home_id     INT UNSIGNED;
    DECLARE v_away_id     INT UNSIGNED;
    DECLARE v_in_squad    INT DEFAULT 0;
    DECLARE v_ban_left    TINYINT UNSIGNED DEFAULT 0;
    DECLARE v_starter_cnt INT DEFAULT 0;

    SELECT season_id, home_team_id, away_team_id
      INTO v_season_id, v_home_id, v_away_id
      FROM matches
     WHERE match_id = NEW.match_id;

    IF NEW.team_id NOT IN (v_home_id, v_away_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Doi bong khong thuoc tran dau nay.';
    END IF;

    SELECT COUNT(*) INTO v_in_squad
      FROM season_squads
     WHERE season_id = v_season_id AND team_id = NEW.team_id AND player_id = NEW.player_id AND is_active = 1;
    IF v_in_squad = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau thu khong nam trong danh sach dang ky cua doi.';
    END IF;

    SET v_ban_left = fn_is_player_suspended(v_season_id, NEW.player_id);
    IF v_ban_left > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau thu dang bi treo gio, khong duoc dua vao doi hinh.';
    END IF;

    IF NEW.lineup_role = 'starter' THEN
        SELECT COUNT(*) INTO v_starter_cnt
          FROM match_lineups
         WHERE match_id = NEW.match_id AND team_id = NEW.team_id AND lineup_role = 'starter';
        IF v_starter_cnt >= 11 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Moi doi chi duoc toi da 11 cau thu da chinh.';
        END IF;
    END IF;
END $$

-- Hoàn vé IE103: khách chỉ được hủy trước giờ đá >= 24h (trừ khi trận hoãn/hủy)
CREATE PROCEDURE sp_refund_ticket_ie103(
    IN  p_ticket_id BIGINT UNSIGNED,
    IN  p_actor     VARCHAR(80),
    OUT p_refunded  DECIMAL(12, 2),
    OUT p_message   VARCHAR(255)
)
BEGIN
    DECLARE v_status    VARCHAR(20);
    DECLARE v_price     DECIMAL(12, 2);
    DECLARE v_match_id  BIGINT UNSIGNED;
    DECLARE v_m_status  VARCHAR(20);
    DECLARE v_kickoff   DATETIME;
    DECLARE v_hours_left INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET p_refunded = 0.00;
    START TRANSACTION;

    SELECT t.ticket_status, t.price, t.match_id, m.status, m.kickoff_time
      INTO v_status, v_price, v_match_id, v_m_status, v_kickoff
      FROM tickets t
      JOIN matches m ON m.match_id = t.match_id
     WHERE t.ticket_id = p_ticket_id
     FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong tim thay ve.';
    END IF;
    IF v_status <> 'valid' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chi hoan tien cho ve da thanh toan va chua su dung.';
    END IF;

    SET v_hours_left = TIMESTAMPDIFF(HOUR, NOW(), v_kickoff);
    IF v_m_status NOT IN ('cancelled', 'postponed') AND v_hours_left < 24 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chi duoc huy/hoan ve truoc gio bong lan it nhat 24 gio.';
    END IF;

    -- Hoàn 100% nếu trận hoãn/hủy, 80% nếu khách tự hủy trước >= 24h
    SET p_refunded = IF(v_m_status IN ('cancelled', 'postponed'), v_price, ROUND(v_price * 0.80, 0));
    SET p_message  = IF(v_m_status IN ('cancelled', 'postponed'),
                        'Hoan 100% do tran dau bi hoan/huy.',
                        'Hoan 80% theo chinh sach huy truoc 24 gio.');

    UPDATE tickets SET ticket_status = 'refunded' WHERE ticket_id = p_ticket_id;

    INSERT INTO audit_logs (table_name, action_type, record_key, actor, new_data)
    VALUES ('tickets', 'UPDATE', CAST(p_ticket_id AS CHAR), p_actor,
            JSON_OBJECT('ticket_status', 'refunded', 'refund_amount', p_refunded, 'reason', p_message));

    COMMIT;
END $$

-- Soát vé IE103: kiểm tra thêm đúng khán đài / cổng
CREATE PROCEDURE sp_checkin_ticket_ie103(
    IN  p_ticket_code VARCHAR(40),
    IN  p_match_id    BIGINT UNSIGNED,
    IN  p_stand_code  VARCHAR(10),
    IN  p_gate_name   VARCHAR(30),
    IN  p_staff_name  VARCHAR(80),
    OUT p_is_valid    TINYINT(1),
    OUT p_message     VARCHAR(255)
)
BEGIN
    DECLARE v_ticket_id   BIGINT UNSIGNED;
    DECLARE v_t_match     BIGINT UNSIGNED;
    DECLARE v_t_status    VARCHAR(20);
    DECLARE v_t_stand     VARCHAR(10);
    DECLARE v_result      VARCHAR(20);
    DECLARE v_code        VARCHAR(40);

    SET v_code = UPPER(TRIM(p_ticket_code));
    SET p_is_valid = 0;

    START TRANSACTION;

    SELECT t.ticket_id, t.match_id, t.ticket_status, sd.stand_code
      INTO v_ticket_id, v_t_match, v_t_status, v_t_stand
      FROM tickets t
      JOIN seats s ON s.seat_id = t.seat_id
      JOIN stands sd ON sd.stand_id = s.stand_id
     WHERE t.ticket_code = v_code
     LIMIT 1
     FOR UPDATE;

    IF v_ticket_id IS NULL THEN
        SET v_result = 'not_found';
        SET p_message = 'Khong tim thay ma ve.';
    ELSEIF v_t_match <> p_match_id THEN
        SET v_result = 'wrong_match';
        SET p_message = CONCAT('Sai tran dau (ve thuoc tran ID=', v_t_match, ').');
    ELSEIF p_stand_code IS NOT NULL AND p_stand_code <> '' AND v_t_stand <> p_stand_code THEN
        SET v_result = 'invalid_status';
        SET p_message = CONCAT('Sai cong/khan dai (ve thuoc khan dai ', v_t_stand, ').');
    ELSEIF v_t_status = 'held' THEN
        SET v_result = 'unpaid';
        SET p_message = 'Ve dang giu cho, chua thu tien.';
    ELSEIF v_t_status = 'used' THEN
        SET v_result = 'already_used';
        SET p_message = 'Ve da duoc su dung truoc do.';
    ELSEIF v_t_status <> 'valid' THEN
        SET v_result = 'invalid_status';
        SET p_message = CONCAT('Ve khong hop le (trang thai: ', v_t_status, ').');
    ELSE
        UPDATE tickets
           SET ticket_status   = 'used',
               checked_in_at   = NOW(),
               checked_in_gate = p_gate_name,
               checked_in_by   = p_staff_name
         WHERE ticket_id = v_ticket_id;
        SET p_is_valid = 1;
        SET v_result = 'accepted';
        SET p_message = CONCAT('Hop le - moi vao khan dai ', v_t_stand, '.');
    END IF;

    INSERT INTO ticket_checkin_logs (ticket_code, ticket_id, match_id, gate_name, staff_name, result, message)
    VALUES (v_code, v_ticket_id, p_match_id, p_gate_name, p_staff_name, v_result, p_message);

    COMMIT;
END $$

-- ============================================================================
-- 8. TÍNH TREO GIÒ THEO QUY TẮC IE103 (THẺ ĐỎ = 1 TRẬN, MỖI 3 THẺ VÀNG = 1 TRẬN)
-- ============================================================================

CREATE PROCEDURE sp_recalculate_suspensions_ie103(
    IN p_season_id INT UNSIGNED
)
BEGIN
    DECLARE v_done       INT DEFAULT 0;
    DECLARE v_match_id   BIGINT UNSIGNED;
    DECLARE v_round_no   TINYINT UNSIGNED;
    DECLARE v_home_id    INT UNSIGNED;
    DECLARE v_away_id    INT UNSIGNED;
    DECLARE v_team_id    INT UNSIGNED;
    DECLARE v_player_id  INT UNSIGNED;
    DECLARE v_side       TINYINT;
    DECLARE v_ym         INT;
    DECLARE v_rm         INT;
    DECLARE v_gm         INT;
    DECLARE v_pm         INT;
    DECLARE v_om         INT;
    DECLARE v_y_acc      SMALLINT UNSIGNED;
    DECLARE v_new_ban    TINYINT UNSIGNED;
    DECLARE v_reason     VARCHAR(255);
    DECLARE v_y_thresh   TINYINT UNSIGNED DEFAULT 3;
    DECLARE v_red_ban    TINYINT UNSIGNED DEFAULT 1;

    DECLARE cur_m CURSOR FOR
        SELECT match_id, round_no, home_team_id, away_team_id
          FROM matches
         WHERE season_id = p_season_id AND status = 'finished'
         ORDER BY round_no ASC, kickoff_time ASC, match_id ASC;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    SELECT yellow_ban_threshold, red_ban_matches
      INTO v_y_thresh, v_red_ban
      FROM seasons WHERE season_id = p_season_id;

    DELETE FROM player_suspensions WHERE season_id = p_season_id AND reason <> 'manual';
    DELETE FROM player_disciplinary_summary WHERE season_id = p_season_id;

    INSERT INTO player_disciplinary_summary (season_id, player_id, team_id)
    SELECT season_id, player_id, team_id FROM season_squads WHERE season_id = p_season_id;

    OPEN cur_m;
    m_loop: LOOP
        FETCH cur_m INTO v_match_id, v_round_no, v_home_id, v_away_id;
        IF v_done = 1 THEN LEAVE m_loop; END IF;

        SET v_side = 1;
        WHILE v_side <= 2 DO
            SET v_team_id = IF(v_side = 1, v_home_id, v_away_id);

            UPDATE player_suspensions
               SET served_matches = LEAST(ban_matches, served_matches + 1)
             WHERE season_id = p_season_id AND team_id = v_team_id
               AND reason <> 'manual' AND served_matches < ban_matches;

            UPDATE player_disciplinary_summary
               SET ban_reason = IF(remaining_ban_matches = 1, NULL, ban_reason),
                   remaining_ban_matches = remaining_ban_matches - 1
             WHERE season_id = p_season_id AND team_id = v_team_id
               AND remaining_ban_matches > 0;

            BEGIN
                DECLARE v_pdone INT DEFAULT 0;
                DECLARE cur_p CURSOR FOR
                    SELECT player_id,
                           SUM(event_type = 'yellow_card'),
                           SUM(event_type = 'red_card'),
                           SUM(event_type IN ('goal', 'penalty_goal')),
                           SUM(event_type = 'penalty_goal'),
                           SUM(event_type = 'own_goal')
                      FROM match_events
                     WHERE match_id = v_match_id AND team_id = v_team_id
                     GROUP BY player_id;
                DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_pdone = 1;

                OPEN cur_p;
                p_loop: LOOP
                    FETCH cur_p INTO v_player_id, v_ym, v_rm, v_gm, v_pm, v_om;
                    IF v_pdone = 1 THEN LEAVE p_loop; END IF;

                    SELECT yellow_cards_accum INTO v_y_acc
                      FROM player_disciplinary_summary
                     WHERE season_id = p_season_id AND player_id = v_player_id;

                    SET v_new_ban = 0;
                    SET v_reason = NULL;

                    UPDATE player_disciplinary_summary
                       SET goals = goals + v_gm,
                           penalty_goals = penalty_goals + v_pm,
                           own_goals = own_goals + v_om,
                           total_yellow_cards = total_yellow_cards + v_ym
                     WHERE season_id = p_season_id AND player_id = v_player_id;

                    IF v_ym >= 2 OR v_rm >= 1 THEN
                        SET v_new_ban = v_new_ban + v_red_ban;
                        SET v_reason = IF(v_ym >= 2, '2 the vang trong tran - nghi tran ke tiep', 'The do - nghi tran ke tiep');
                        INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                        VALUES (p_season_id, v_player_id, v_team_id, v_match_id, IF(v_ym >= 2, 'second_yellow', 'direct_red'), v_red_ban, v_reason);
                        UPDATE player_disciplinary_summary SET red_cards = red_cards + 1
                         WHERE season_id = p_season_id AND player_id = v_player_id;
                    END IF;

                    IF v_ym = 1 THEN
                        SET v_y_acc = v_y_acc + 1;
                        UPDATE player_disciplinary_summary SET yellow_cards_accum = v_y_acc
                         WHERE season_id = p_season_id AND player_id = v_player_id;
                        IF v_y_acc % v_y_thresh = 0 THEN
                            SET v_new_ban = v_new_ban + 1;
                            SET v_reason = CONCAT('Tich luy ', v_y_acc, ' the vang - nghi 1 tran');
                            INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                            VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'accum_5_yellow', 1, v_reason);
                        END IF;
                    END IF;

                    IF v_new_ban > 0 THEN
                        UPDATE player_disciplinary_summary
                           SET remaining_ban_matches = remaining_ban_matches + v_new_ban,
                               ban_reason = v_reason
                         WHERE season_id = p_season_id AND player_id = v_player_id;
                    END IF;
                END LOOP p_loop;
                CLOSE cur_p;
            END;

            SET v_side = v_side + 1;
        END WHILE;
    END LOOP m_loop;
    CLOSE cur_m;

    -- Cộng lại các án treo giò thủ công đang còn hiệu lực (giữ tính idempotent)
    UPDATE player_disciplinary_summary pds
      JOIN (
          SELECT player_id,
                 SUM(ban_matches - served_matches) AS manual_ban
            FROM player_suspensions
           WHERE season_id = p_season_id
             AND reason = 'manual'
             AND served_matches < ban_matches
           GROUP BY player_id
      ) ms ON ms.player_id = pds.player_id
       SET pds.remaining_ban_matches = pds.remaining_ban_matches + ms.manual_ban,
           pds.ban_reason = COALESCE(pds.ban_reason, 'An treo gio thu cong')
     WHERE pds.season_id = p_season_id;
END $$

-- Thay trg_matches_au de dung quy tac ky luat IE103 (do=1 tran, 3 vang=1 tran)
DROP TRIGGER IF EXISTS trg_matches_au $$
CREATE TRIGGER trg_matches_au
AFTER UPDATE ON matches
FOR EACH ROW
BEGIN
    IF OLD.kickoff_time <> NEW.kickoff_time
       OR OLD.stadium_id <> NEW.stadium_id
       OR OLD.main_referee_id <> NEW.main_referee_id
       OR OLD.status <> NEW.status
       OR OLD.home_score <> NEW.home_score
       OR OLD.away_score <> NEW.away_score THEN
        INSERT INTO audit_logs (table_name, action_type, record_key, actor, old_data, new_data)
        VALUES (
            'matches',
            'UPDATE',
            CAST(NEW.match_id AS CHAR),
            CURRENT_USER(),
            JSON_OBJECT(
                'kickoff_time', OLD.kickoff_time,
                'stadium_id', OLD.stadium_id,
                'main_referee_id', OLD.main_referee_id,
                'status', OLD.status,
                'home_score', OLD.home_score,
                'away_score', OLD.away_score
            ),
            JSON_OBJECT(
                'kickoff_time', NEW.kickoff_time,
                'stadium_id', NEW.stadium_id,
                'main_referee_id', NEW.main_referee_id,
                'status', NEW.status,
                'home_score', NEW.home_score,
                'away_score', NEW.away_score
            )
        );
    END IF;

    IF NEW.status = 'finished' OR OLD.status = 'finished' THEN
        CALL sp_recalculate_standings(NEW.season_id);
        CALL sp_recalculate_suspensions_ie103(NEW.season_id);
    END IF;
END $$

DELIMITER ;

-- ============================================================================
-- 9. VIEW TỔNG KẾT MÙA GIẢI (QT6): VÔ ĐỊCH, Á QUÂN, VUA PHÁ LƯỚI, FAIR-PLAY
-- ============================================================================

CREATE OR REPLACE VIEW vw_season_summary_ie103 AS
SELECT
    se.season_id,
    se.season_name,
    se.status,
    (SELECT t.team_name FROM standings s JOIN teams t ON t.team_id = s.team_id
      WHERE s.season_id = se.season_id AND s.rank_position = 1 LIMIT 1) AS champion_team,
    (SELECT t.team_name FROM standings s JOIN teams t ON t.team_id = s.team_id
      WHERE s.season_id = se.season_id AND s.rank_position = 2 LIMIT 1) AS runner_up_team,
    (SELECT CONCAT(p.full_name, ' (', pds.goals, ' bàn)')
       FROM player_disciplinary_summary pds JOIN players p ON p.player_id = pds.player_id
      WHERE pds.season_id = se.season_id ORDER BY pds.goals DESC, pds.penalty_goals ASC LIMIT 1) AS top_scorer,
    (SELECT CONCAT(t.team_name, ' (', (s.yellow_cards + s.red_cards * 3), ' điểm phạt)')
       FROM standings s JOIN teams t ON t.team_id = s.team_id
      WHERE s.season_id = se.season_id
      ORDER BY (s.yellow_cards + s.red_cards * 3) ASC, s.rank_position ASC LIMIT 1) AS fair_play_team,
    (SELECT COALESCE(SUM(total_revenue), 0) FROM vw_ticket_revenue_summary r WHERE r.season_id = se.season_id) AS total_ticket_revenue,
    (SELECT COALESCE(SUM(tickets_checked_in), 0) FROM vw_ticket_revenue_summary r WHERE r.season_id = se.season_id) AS total_attendance
FROM seasons se;
