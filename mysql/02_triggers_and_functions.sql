-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 02: Hàm tiện ích (Functions) và Ràng buộc tự động (Triggers)
-- ============================================================================

USE ngoai_hang_em;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- Dọn dẹp hàm và trigger cũ (nếu cài đặt lại)
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS fn_get_ticket_price $$
DROP FUNCTION IF EXISTS fn_is_player_suspended $$
DROP FUNCTION IF EXISTS fn_count_match_goals $$

DROP TRIGGER IF EXISTS trg_seats_ai $$
DROP TRIGGER IF EXISTS trg_seats_au $$
DROP TRIGGER IF EXISTS trg_seats_ad $$
DROP TRIGGER IF EXISTS trg_season_teams_ai $$
DROP TRIGGER IF EXISTS trg_squad_bi $$
DROP TRIGGER IF EXISTS trg_squad_bu $$
DROP TRIGGER IF EXISTS trg_matches_bi $$
DROP TRIGGER IF EXISTS trg_matches_bu $$
DROP TRIGGER IF EXISTS trg_matches_au $$
DROP TRIGGER IF EXISTS trg_events_bi $$
DROP TRIGGER IF EXISTS trg_events_ai $$
DROP TRIGGER IF EXISTS trg_events_au $$
DROP TRIGGER IF EXISTS trg_events_ad $$
DROP TRIGGER IF EXISTS trg_tickets_bi $$
DROP TRIGGER IF EXISTS trg_tickets_bu $$

-- ============================================================================
-- 1. CÁC HÀM TIỆN ÍCH (STORED FUNCTIONS)
-- ============================================================================

CREATE FUNCTION fn_get_ticket_price(
    p_match_id BIGINT UNSIGNED,
    p_seat_id  BIGINT UNSIGNED
)
RETURNS DECIMAL(12, 2)
READS SQL DATA
BEGIN
    DECLARE v_price DECIMAL(12, 2);

    SELECT COALESCE(mpt.price, st.base_price)
      INTO v_price
      FROM seats s
      JOIN stands st ON st.stand_id = s.stand_id
      LEFT JOIN match_price_tiers mpt
             ON mpt.match_id = p_match_id
            AND mpt.stand_id = st.stand_id
     WHERE s.seat_id = p_seat_id
     LIMIT 1;

    RETURN v_price;
END $$

CREATE FUNCTION fn_is_player_suspended(
    p_season_id INT UNSIGNED,
    p_player_id INT UNSIGNED
)
RETURNS TINYINT UNSIGNED
READS SQL DATA
BEGIN
    DECLARE v_ban TINYINT UNSIGNED DEFAULT 0;

    SELECT COALESCE(remaining_ban_matches, 0)
      INTO v_ban
      FROM player_disciplinary_summary
     WHERE season_id = p_season_id
       AND player_id = p_player_id
     LIMIT 1;

    RETURN v_ban;
END $$

CREATE FUNCTION fn_count_match_goals(
    p_match_id BIGINT UNSIGNED,
    p_team_id  INT UNSIGNED
)
RETURNS SMALLINT UNSIGNED
READS SQL DATA
BEGIN
    DECLARE v_goals SMALLINT UNSIGNED DEFAULT 0;

    -- Bàn thắng được tính cho p_team_id:
    --   - goal / penalty_goal do cầu thủ của p_team_id ghi
    --   - own_goal do cầu thủ đội đối phương phản lưới
    SELECT COUNT(*)
      INTO v_goals
      FROM match_events e
     WHERE e.match_id = p_match_id
       AND (
            (e.team_id = p_team_id AND e.event_type IN ('goal', 'penalty_goal'))
         OR (e.team_id <> p_team_id AND e.event_type = 'own_goal')
       );

    RETURN v_goals;
END $$

-- ============================================================================
-- 2. TRIGGER ĐỒNG BỘ SỨC CHỨA SÂN VẬN ĐỘNG
-- ============================================================================

CREATE TRIGGER trg_seats_ai
AFTER INSERT ON seats
FOR EACH ROW
BEGIN
    UPDATE stadiums s
      JOIN stands st ON st.stadium_id = s.stadium_id
       SET s.capacity = (
           SELECT COUNT(*)
             FROM seats sx
             JOIN stands stx ON stx.stand_id = sx.stand_id
            WHERE stx.stadium_id = s.stadium_id
              AND sx.is_active = 1
       )
     WHERE st.stand_id = NEW.stand_id;
END $$

CREATE TRIGGER trg_seats_au
AFTER UPDATE ON seats
FOR EACH ROW
BEGIN
    IF OLD.is_active <> NEW.is_active OR OLD.stand_id <> NEW.stand_id THEN
        UPDATE stadiums s
          JOIN stands st ON st.stadium_id = s.stadium_id
           SET s.capacity = (
               SELECT COUNT(*)
                 FROM seats sx
                 JOIN stands stx ON stx.stand_id = sx.stand_id
                WHERE stx.stadium_id = s.stadium_id
                  AND sx.is_active = 1
           )
         WHERE st.stand_id IN (OLD.stand_id, NEW.stand_id);
    END IF;
END $$

CREATE TRIGGER trg_seats_ad
AFTER DELETE ON seats
FOR EACH ROW
BEGIN
    UPDATE stadiums s
      JOIN stands st ON st.stadium_id = s.stadium_id
       SET s.capacity = (
           SELECT COUNT(*)
             FROM seats sx
             JOIN stands stx ON stx.stand_id = sx.stand_id
            WHERE stx.stadium_id = s.stadium_id
              AND sx.is_active = 1
       )
     WHERE st.stand_id = OLD.stand_id;
END $$

-- ============================================================================
-- 3. TRIGGER KHỞI TẠO DÒNG BẢNG XẾP HẠNG KHI ĐỘI THAM GIA MÙA GIẢI
-- ============================================================================

CREATE TRIGGER trg_season_teams_ai
AFTER INSERT ON season_teams
FOR EACH ROW
BEGIN
    INSERT IGNORE INTO standings (season_id, team_id)
    VALUES (NEW.season_id, NEW.team_id);
END $$

-- ============================================================================
-- 4. TRIGGER KIỂM TRA GIỚI HẠN ĐĂNG KÝ CẦU THỦ (25 SENIOR, 17 NGOÀI HOME GROWN)
-- ============================================================================

CREATE TRIGGER trg_squad_bi
BEFORE INSERT ON season_squads
FOR EACH ROW
BEGIN
    DECLARE v_senior_cnt INT DEFAULT 0;
    DECLARE v_non_hg_cnt INT DEFAULT 0;

    IF NEW.is_active = 1 AND NEW.is_u21 = 0 THEN
        SELECT COUNT(*),
               COALESCE(SUM(CASE WHEN is_home_grown = 0 THEN 1 ELSE 0 END), 0)
          INTO v_senior_cnt, v_non_hg_cnt
          FROM season_squads
         WHERE season_id = NEW.season_id
           AND team_id   = NEW.team_id
           AND is_active = 1
           AND is_u21    = 0;

        IF v_senior_cnt >= 25 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Đội đã đăng ký tối đa 25 cầu thủ senior (không tính U21).';
        END IF;

        IF NEW.is_home_grown = 0 AND v_non_hg_cnt >= 17 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Đội đã đủ 17 cầu thủ ngoài diện Home Grown.';
        END IF;
    END IF;
END $$

CREATE TRIGGER trg_squad_bu
BEFORE UPDATE ON season_squads
FOR EACH ROW
BEGIN
    DECLARE v_senior_cnt INT DEFAULT 0;
    DECLARE v_non_hg_cnt INT DEFAULT 0;

    IF NEW.is_active = 1 AND NEW.is_u21 = 0 THEN
        SELECT COUNT(*),
               COALESCE(SUM(CASE WHEN is_home_grown = 0 THEN 1 ELSE 0 END), 0)
          INTO v_senior_cnt, v_non_hg_cnt
          FROM season_squads
         WHERE season_id = NEW.season_id
           AND team_id   = NEW.team_id
           AND is_active = 1
           AND is_u21    = 0
           AND squad_id <> NEW.squad_id;

        IF v_senior_cnt >= 25 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Đội đã đăng ký tối đa 25 cầu thủ senior (không tính U21).';
        END IF;

        IF NEW.is_home_grown = 0 AND v_non_hg_cnt >= 17 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Đội đã đủ 17 cầu thủ ngoài diện Home Grown.';
        END IF;
    END IF;
END $$

-- ============================================================================
-- 5. TRIGGER CHỐNG XUNG ĐỘT LỊCH THI ĐẤU (SÂN, THỜI GIAN, TRỌNG TÀI, NGHỈ 48H)
--    VÀ TỰ ĐỘNG CẬP NHẬT BẢNG XẾP HẠNG + ÁN TREO GIÒ
-- ============================================================================

CREATE TRIGGER trg_matches_bi
BEFORE INSERT ON matches
FOR EACH ROW
BEGIN
    DECLARE v_conflict_msg VARCHAR(128) DEFAULT NULL;

    -- Kiểm tra các trọng tài trong cùng 1 trận không được trùng nhau
    IF (NEW.assistant_ref1_id IS NOT NULL AND NEW.assistant_ref1_id = NEW.main_referee_id)
       OR (NEW.assistant_ref2_id IS NOT NULL AND NEW.assistant_ref2_id IN (NEW.main_referee_id, COALESCE(NEW.assistant_ref1_id, 0)))
       OR (NEW.fourth_official_id IS NOT NULL AND NEW.fourth_official_id IN (NEW.main_referee_id, COALESCE(NEW.assistant_ref1_id, 0), COALESCE(NEW.assistant_ref2_id, 0))) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Xung đột trọng tài: các vị trí trọng tài trong cùng một trận phải khác nhau.';
    END IF;

    IF NEW.status NOT IN ('cancelled', 'postponed') THEN
        -- 1. Kiểm tra xung đột SÂN VẬN ĐỘNG (khoảng cách < max slot duration, mặc định 150 phút)
        SELECT LEFT(CONCAT('Xung dot san voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
          INTO v_conflict_msg
          FROM matches m
         WHERE m.status NOT IN ('cancelled', 'postponed')
           AND m.stadium_id = NEW.stadium_id
           AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < GREATEST(m.slot_duration_min, NEW.slot_duration_min)
         LIMIT 1;

        IF v_conflict_msg IS NOT NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
        END IF;

        -- 2. Kiểm tra xung đột TRỌNG TÀI (trên cả 4 vị trí trọng tài, mặc định 150 phút)
        SELECT LEFT(CONCAT('Xung dot trong tai voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
          INTO v_conflict_msg
          FROM matches m
         WHERE m.status NOT IN ('cancelled', 'postponed')
           AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < GREATEST(m.slot_duration_min, NEW.slot_duration_min)
           AND (
                NEW.main_referee_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id)
             OR (NEW.assistant_ref1_id IS NOT NULL AND NEW.assistant_ref1_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
             OR (NEW.assistant_ref2_id IS NOT NULL AND NEW.assistant_ref2_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
             OR (NEW.fourth_official_id IS NOT NULL AND NEW.fourth_official_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
           )
         LIMIT 1;

        IF v_conflict_msg IS NOT NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
        END IF;

        -- 3. Kiểm tra thời gian nghỉ tối thiểu 48 giờ (2880 phút) cho cả hai đội
        SELECT LEFT(CONCAT('Doi chua du 48h nghi so voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
          INTO v_conflict_msg
          FROM matches m
         WHERE m.status NOT IN ('cancelled', 'postponed')
           AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < 2880
           AND (
                m.home_team_id IN (NEW.home_team_id, NEW.away_team_id)
             OR m.away_team_id IN (NEW.home_team_id, NEW.away_team_id)
           )
         LIMIT 1;

        IF v_conflict_msg IS NOT NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
        END IF;
    END IF;
END $$

CREATE TRIGGER trg_matches_bu
BEFORE UPDATE ON matches
FOR EACH ROW
BEGIN
    DECLARE v_conflict_msg VARCHAR(128) DEFAULT NULL;
    DECLARE v_schedule_changed TINYINT(1) DEFAULT 0;

    IF (NEW.stadium_id <> OLD.stadium_id)
       OR (NEW.kickoff_time <> OLD.kickoff_time)
       OR (NEW.slot_duration_min <> OLD.slot_duration_min)
       OR (NEW.main_referee_id <> OLD.main_referee_id)
       OR (COALESCE(NEW.assistant_ref1_id, 0) <> COALESCE(OLD.assistant_ref1_id, 0))
       OR (COALESCE(NEW.assistant_ref2_id, 0) <> COALESCE(OLD.assistant_ref2_id, 0))
       OR (COALESCE(NEW.fourth_official_id, 0) <> COALESCE(OLD.fourth_official_id, 0))
       OR (NEW.home_team_id <> OLD.home_team_id)
       OR (NEW.away_team_id <> OLD.away_team_id)
       OR (NEW.status <> OLD.status) THEN
        SET v_schedule_changed = 1;
    END IF;

    IF v_schedule_changed = 1 THEN
        IF (NEW.assistant_ref1_id IS NOT NULL AND NEW.assistant_ref1_id = NEW.main_referee_id)
           OR (NEW.assistant_ref2_id IS NOT NULL AND NEW.assistant_ref2_id IN (NEW.main_referee_id, COALESCE(NEW.assistant_ref1_id, 0)))
           OR (NEW.fourth_official_id IS NOT NULL AND NEW.fourth_official_id IN (NEW.main_referee_id, COALESCE(NEW.assistant_ref1_id, 0), COALESCE(NEW.assistant_ref2_id, 0))) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Xung đột trọng tài: các vị trí trọng tài trong cùng một trận phải khác nhau.';
        END IF;

        IF NEW.status NOT IN ('cancelled', 'postponed') THEN
            SELECT LEFT(CONCAT('Xung dot san voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
              INTO v_conflict_msg
              FROM matches m
             WHERE m.match_id <> NEW.match_id
               AND m.status NOT IN ('cancelled', 'postponed')
               AND m.stadium_id = NEW.stadium_id
               AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < GREATEST(m.slot_duration_min, NEW.slot_duration_min)
             LIMIT 1;

            IF v_conflict_msg IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
            END IF;

            SELECT LEFT(CONCAT('Xung dot trong tai voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
              INTO v_conflict_msg
              FROM matches m
             WHERE m.match_id <> NEW.match_id
               AND m.status NOT IN ('cancelled', 'postponed')
               AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < GREATEST(m.slot_duration_min, NEW.slot_duration_min)
               AND (
                    NEW.main_referee_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id)
                 OR (NEW.assistant_ref1_id IS NOT NULL AND NEW.assistant_ref1_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
                 OR (NEW.assistant_ref2_id IS NOT NULL AND NEW.assistant_ref2_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
                 OR (NEW.fourth_official_id IS NOT NULL AND NEW.fourth_official_id IN (m.main_referee_id, m.assistant_ref1_id, m.assistant_ref2_id, m.fourth_official_id))
               )
             LIMIT 1;

            IF v_conflict_msg IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
            END IF;

            SELECT LEFT(CONCAT('Doi chua du 48h nghi so voi tran ID=', m.match_id, ' (V', m.round_no, ', ', DATE_FORMAT(m.kickoff_time, '%Y-%m-%d %H:%i'), ')'), 120)
              INTO v_conflict_msg
              FROM matches m
             WHERE m.match_id <> NEW.match_id
               AND m.status NOT IN ('cancelled', 'postponed')
               AND ABS(TIMESTAMPDIFF(MINUTE, m.kickoff_time, NEW.kickoff_time)) < 2880
               AND (
                    m.home_team_id IN (NEW.home_team_id, NEW.away_team_id)
                 OR m.away_team_id IN (NEW.home_team_id, NEW.away_team_id)
               )
             LIMIT 1;

            IF v_conflict_msg IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_conflict_msg;
            END IF;
        END IF;
    END IF;
END $$

CREATE TRIGGER trg_matches_au
AFTER UPDATE ON matches
FOR EACH ROW
BEGIN
    -- Ghi nhận nhật ký khi thay đổi lịch hoặc trạng thái trận đấu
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

    -- Khi trận kết thúc hoặc thay đổi tỷ số/trạng thái liên quan đến 'finished'
    -- tự động tính lại bảng xếp hạng và trạng thái treo giò
    IF NEW.status = 'finished' OR OLD.status = 'finished' THEN
        CALL sp_recalculate_standings(NEW.season_id);
        CALL sp_recalculate_suspensions(NEW.season_id);
    END IF;
END $$

-- ============================================================================
-- 6. TRIGGER KIỂM SOÁT DIỄN BIẾN TRẬN ĐẤU & CẬP NHẬT TỶ SỐ TỰ ĐỘNG
-- ============================================================================

CREATE TRIGGER trg_events_bi
BEFORE INSERT ON match_events
FOR EACH ROW
BEGIN
    DECLARE v_season_id     INT UNSIGNED;
    DECLARE v_home_team_id  INT UNSIGNED;
    DECLARE v_away_team_id  INT UNSIGNED;
    DECLARE v_match_status  VARCHAR(20);
    DECLARE v_in_squad      INT DEFAULT 0;
    DECLARE v_rel_in_squad  INT DEFAULT 0;
    DECLARE v_ban_left      TINYINT UNSIGNED DEFAULT 0;
    DECLARE v_already_out   INT DEFAULT 0;
    DECLARE v_yellow_count  INT DEFAULT 0;
    DECLARE v_sub_count     INT DEFAULT 0;
    DECLARE v_sub_windows   INT DEFAULT 0;
    DECLARE v_same_window   INT DEFAULT 0;

    SELECT season_id, home_team_id, away_team_id, status
      INTO v_season_id, v_home_team_id, v_away_team_id, v_match_status
      FROM matches
     WHERE match_id = NEW.match_id;

    IF v_match_status IN ('cancelled', 'postponed') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Không thể ghi diễn biến cho trận đã bị hoãn hoặc hủy.';
    END IF;

    IF NEW.team_id NOT IN (v_home_team_id, v_away_team_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Đội bóng không tham gia trận đấu này.';
    END IF;

    -- Kiểm tra cầu thủ thuộc biên chế đội trong mùa giải
    SELECT COUNT(*)
      INTO v_in_squad
      FROM season_squads
     WHERE season_id = v_season_id
       AND team_id   = NEW.team_id
       AND player_id = NEW.player_id
       AND is_active = 1;

    IF v_in_squad = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cầu thủ không nằm trong danh sách đăng ký của đội ở mùa giải này.';
    END IF;

    -- Chặn cầu thủ đang bị treo giò ra sân (áp dụng cho trận chưa kết thúc)
    IF v_match_status IN ('scheduled', 'live') THEN
        SET v_ban_left = fn_is_player_suspended(v_season_id, NEW.player_id);
        IF v_ban_left > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Cầu thủ này đang bị treo giò, không được phép thi đấu.';
        END IF;
    END IF;

    -- Kiểm tra cầu thủ đã rời sân (thẻ đỏ, thay ra, hoặc đã nhận 2 thẻ vàng)
    SELECT COUNT(*)
      INTO v_already_out
      FROM match_events
     WHERE match_id = NEW.match_id
       AND player_id = NEW.player_id
       AND event_type IN ('red_card', 'sub_out');

    SELECT COUNT(*)
      INTO v_yellow_count
      FROM match_events
     WHERE match_id = NEW.match_id
       AND player_id = NEW.player_id
       AND event_type = 'yellow_card';

    IF v_already_out > 0 OR v_yellow_count >= 2 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cầu thủ này đã rời sân (thẻ đỏ, 2 thẻ vàng hoặc đã bị thay ra).';
    END IF;

    -- Kiểm tra quy định thay người: tối đa 5 cầu thủ, tối đa 3 lượt (không tính nghỉ giữa hiệp phút 45)
    IF NEW.event_type = 'sub_out' THEN
        IF NEW.related_player_id IS NOT NULL THEN
            IF NEW.related_player_id = NEW.player_id THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Cầu thủ vào sân không được trùng với cầu thủ rời sân.';
            END IF;

            SELECT COUNT(*)
              INTO v_rel_in_squad
              FROM season_squads
             WHERE season_id = v_season_id
               AND team_id   = NEW.team_id
               AND player_id = NEW.related_player_id
               AND is_active = 1;

            IF v_rel_in_squad = 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Cầu thủ vào sân không thuộc danh sách đăng ký của đội.';
            END IF;

            IF v_match_status IN ('scheduled', 'live')
               AND fn_is_player_suspended(v_season_id, NEW.related_player_id) > 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Cầu thủ vào sân đang bị treo giò.';
            END IF;
        END IF;

        SELECT COUNT(*)
          INTO v_sub_count
          FROM match_events
         WHERE match_id = NEW.match_id
           AND team_id  = NEW.team_id
           AND event_type = 'sub_out';

        IF v_sub_count >= 5 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Mỗi đội chỉ được thay tối đa 5 cầu thủ trong một trận.';
        END IF;

        IF NEW.minute <> 45 THEN
            SELECT COUNT(DISTINCT minute)
              INTO v_sub_windows
              FROM match_events
             WHERE match_id = NEW.match_id
               AND team_id  = NEW.team_id
               AND event_type = 'sub_out'
               AND minute <> 45;

            SELECT COUNT(*)
              INTO v_same_window
              FROM match_events
             WHERE match_id = NEW.match_id
               AND team_id  = NEW.team_id
               AND event_type = 'sub_out'
               AND minute = NEW.minute;

            IF v_same_window = 0 AND v_sub_windows >= 3 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Mỗi đội chỉ được thay người tối đa 3 lượt (không tính nghỉ giữa hiệp phút 45).';
            END IF;
        END IF;
    END IF;
END $$

CREATE TRIGGER trg_events_ai
AFTER INSERT ON match_events
FOR EACH ROW
BEGIN
    DECLARE v_home_team_id INT UNSIGNED;
    DECLARE v_away_team_id INT UNSIGNED;
    DECLARE v_season_id    INT UNSIGNED;
    DECLARE v_status       VARCHAR(20);

    SELECT season_id, home_team_id, away_team_id, status
      INTO v_season_id, v_home_team_id, v_away_team_id, v_status
      FROM matches
     WHERE match_id = NEW.match_id;

    IF NEW.event_type IN ('goal', 'penalty_goal', 'own_goal') THEN
        UPDATE matches
           SET home_score = fn_count_match_goals(NEW.match_id, v_home_team_id),
               away_score = fn_count_match_goals(NEW.match_id, v_away_team_id)
         WHERE match_id = NEW.match_id;
    ELSEIF v_status = 'finished' AND NEW.event_type IN ('yellow_card', 'red_card') THEN
        CALL sp_recalculate_standings(v_season_id);
        CALL sp_recalculate_suspensions(v_season_id);
    END IF;
END $$

CREATE TRIGGER trg_events_au
AFTER UPDATE ON match_events
FOR EACH ROW
BEGIN
    DECLARE v_home_team_id INT UNSIGNED;
    DECLARE v_away_team_id INT UNSIGNED;
    DECLARE v_season_id    INT UNSIGNED;
    DECLARE v_status       VARCHAR(20);

    SELECT season_id, home_team_id, away_team_id, status
      INTO v_season_id, v_home_team_id, v_away_team_id, v_status
      FROM matches
     WHERE match_id = NEW.match_id;

    IF NEW.event_type IN ('goal', 'penalty_goal', 'own_goal')
       OR OLD.event_type IN ('goal', 'penalty_goal', 'own_goal') THEN
        UPDATE matches
           SET home_score = fn_count_match_goals(NEW.match_id, v_home_team_id),
               away_score = fn_count_match_goals(NEW.match_id, v_away_team_id)
         WHERE match_id = NEW.match_id;
    ELSEIF v_status = 'finished' THEN
        CALL sp_recalculate_standings(v_season_id);
        CALL sp_recalculate_suspensions(v_season_id);
    END IF;
END $$

CREATE TRIGGER trg_events_ad
AFTER DELETE ON match_events
FOR EACH ROW
BEGIN
    DECLARE v_home_team_id INT UNSIGNED;
    DECLARE v_away_team_id INT UNSIGNED;
    DECLARE v_season_id    INT UNSIGNED;
    DECLARE v_status       VARCHAR(20);

    SELECT season_id, home_team_id, away_team_id, status
      INTO v_season_id, v_home_team_id, v_away_team_id, v_status
      FROM matches
     WHERE match_id = OLD.match_id;

    IF OLD.event_type IN ('goal', 'penalty_goal', 'own_goal') THEN
        UPDATE matches
           SET home_score = fn_count_match_goals(OLD.match_id, v_home_team_id),
               away_score = fn_count_match_goals(OLD.match_id, v_away_team_id)
         WHERE match_id = OLD.match_id;
    ELSEIF v_status = 'finished' THEN
        CALL sp_recalculate_standings(v_season_id);
        CALL sp_recalculate_suspensions(v_season_id);
    END IF;
END $$

-- ============================================================================
-- 7. TRIGGER KIỂM SOÁT HỢP LỆ GHẾ NGỒI TRÊN VÉ
-- ============================================================================

CREATE TRIGGER trg_tickets_bi
BEFORE INSERT ON tickets
FOR EACH ROW
BEGIN
    DECLARE v_match_stadium INT UNSIGNED;
    DECLARE v_match_status  VARCHAR(20);
    DECLARE v_sales_open    TINYINT(1);
    DECLARE v_seat_stadium  INT UNSIGNED;
    DECLARE v_seat_active   TINYINT(1);

    SELECT stadium_id, status, ticket_sales_open
      INTO v_match_stadium, v_match_status, v_sales_open
      FROM matches
     WHERE match_id = NEW.match_id;

    SELECT st.stadium_id, s.is_active
      INTO v_seat_stadium, v_seat_active
      FROM seats s
      JOIN stands st ON st.stand_id = s.stand_id
     WHERE s.seat_id = NEW.seat_id;

    IF v_match_status IN ('cancelled', 'postponed') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Không thể phát hành vé cho trận đấu đã hoãn hoặc hủy.';
    END IF;

    IF NEW.ticket_status IN ('held', 'valid') AND v_sales_open = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Trận đấu hiện đang đóng cổng bán vé.';
    END IF;

    IF v_seat_stadium <> v_match_stadium THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Ghế ngồi không thuộc sân vận động tổ chức trận đấu này.';
    END IF;

    IF v_seat_active = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Ghế ngồi này đang tạm khóa bảo trì.';
    END IF;
END $$

CREATE TRIGGER trg_tickets_bu
BEFORE UPDATE ON tickets
FOR EACH ROW
BEGIN
    DECLARE v_match_stadium INT UNSIGNED;
    DECLARE v_seat_stadium  INT UNSIGNED;

    IF NEW.match_id <> OLD.match_id OR NEW.seat_id <> OLD.seat_id THEN
        SELECT stadium_id INTO v_match_stadium FROM matches WHERE match_id = NEW.match_id;
        SELECT st.stadium_id
          INTO v_seat_stadium
          FROM seats s
          JOIN stands st ON st.stand_id = s.stand_id
         WHERE s.seat_id = NEW.seat_id;

        IF v_seat_stadium <> v_match_stadium THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Ghế ngồi không thuộc sân vận động tổ chức trận đấu này.';
        END IF;
    END IF;
END $$

DELIMITER ;
