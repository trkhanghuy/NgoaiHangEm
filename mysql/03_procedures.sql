-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 03: Thủ tục lưu trữ (Stored Procedures)
-- Bao gồm: Lập/đổi lịch, Giữ/bán/thanh toán/soát vé, Diễn biến trận đấu,
--          Tự động tính bảng xếp hạng & treo giò, Tạo ghế sân vận động
-- ============================================================================

USE ngoai_hang_em;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_populate_stadium_seats $$
DROP PROCEDURE IF EXISTS sp_recalculate_standings $$
DROP PROCEDURE IF EXISTS sp_recalculate_suspensions $$
DROP PROCEDURE IF EXISTS sp_reschedule_match $$
DROP PROCEDURE IF EXISTS sp_record_match_event $$
DROP PROCEDURE IF EXISTS sp_confirm_match_result $$
DROP PROCEDURE IF EXISTS sp_release_expired_holds $$
DROP PROCEDURE IF EXISTS sp_create_ticket_order $$
DROP PROCEDURE IF EXISTS sp_confirm_order_payment $$
DROP PROCEDURE IF EXISTS sp_cancel_ticket_order $$
DROP PROCEDURE IF EXISTS sp_checkin_ticket $$
DROP PROCEDURE IF EXISTS sp_report_revenue_by_channel $$

-- ============================================================================
-- 1. TẠO SƠ ĐỒ GHẾ TỰ ĐỘNG CHO MỘT KHÁN ĐÀI
-- ============================================================================

CREATE PROCEDURE sp_populate_stadium_seats(
    IN p_stand_id INT UNSIGNED
)
BEGIN
    DECLARE v_rows INT;
    DECLARE v_cols INT;
    DECLARE v_r INT DEFAULT 1;
    DECLARE v_c INT DEFAULT 1;
    DECLARE v_code VARCHAR(10);

    SELECT total_rows, seats_per_row, stand_code
      INTO v_rows, v_cols, v_code
      FROM stands
     WHERE stand_id = p_stand_id;

    WHILE v_r <= v_rows DO
        SET v_c = 1;
        WHILE v_c <= v_cols DO
            INSERT IGNORE INTO seats (stand_id, row_num, col_num, seat_type, is_active)
            VALUES (
                p_stand_id,
                v_r,
                v_c,
                CASE
                    WHEN v_code = 'T' AND v_r <= 2 THEN 'vip'
                    ELSE 'standard'
                END,
                1
            );
            SET v_c = v_c + 1;
        END WHILE;
        SET v_r = v_r + 1;
    END WHILE;
END $$

-- ============================================================================
-- 2. TÍNH LẠI BẢNG XẾP HẠNG (KHÔNG DÙNG TRANSACTION/TEMP TABLE ĐỂ GỌI ĐƯỢC TỪ TRIGGER)
--    Tiêu chí xếp hạng: Điểm -> Hiệu số -> Bàn thắng -> Điểm đối đầu ->
--                        Bàn sân khách đối đầu -> Tên đội
-- ============================================================================

CREATE PROCEDURE sp_recalculate_standings(
    IN p_season_id INT UNSIGNED
)
BEGIN
    -- Đảm bảo mọi đội của mùa giải đều có dòng trong bảng standings
    INSERT IGNORE INTO standings (season_id, team_id)
    SELECT season_id, team_id
      FROM season_teams
     WHERE season_id = p_season_id;

    -- Reset và tổng hợp số liệu từ các trận đã kết thúc
    UPDATE standings st
      LEFT JOIN (
          SELECT
              x.team_id,
              COUNT(*) AS played,
              SUM(CASE WHEN x.gf > x.ga THEN 1 ELSE 0 END) AS won,
              SUM(CASE WHEN x.gf = x.ga THEN 1 ELSE 0 END) AS drawn,
              SUM(CASE WHEN x.gf < x.ga THEN 1 ELSE 0 END) AS lost,
              SUM(x.gf) AS goals_for,
              SUM(x.ga) AS goals_against,
              SUM(CASE WHEN x.gf > x.ga THEN 3 WHEN x.gf = x.ga THEN 1 ELSE 0 END) AS points
          FROM (
              SELECT home_team_id AS team_id, home_score AS gf, away_score AS ga
                FROM matches
               WHERE season_id = p_season_id AND status = 'finished'
              UNION ALL
              SELECT away_team_id AS team_id, away_score AS gf, home_score AS ga
                FROM matches
               WHERE season_id = p_season_id AND status = 'finished'
          ) x
          GROUP BY x.team_id
      ) agg ON agg.team_id = st.team_id
      LEFT JOIN (
          SELECT
              e.team_id,
              SUM(CASE WHEN e.event_type = 'yellow_card' THEN 1 ELSE 0 END) AS yc,
              SUM(CASE WHEN e.event_type = 'red_card' THEN 1 ELSE 0 END) AS rc
          FROM match_events e
          JOIN matches m ON m.match_id = e.match_id
         WHERE m.season_id = p_season_id
           AND m.status = 'finished'
         GROUP BY e.team_id
      ) cards ON cards.team_id = st.team_id
       SET st.played        = COALESCE(agg.played, 0),
           st.won           = COALESCE(agg.won, 0),
           st.drawn         = COALESCE(agg.drawn, 0),
           st.lost          = COALESCE(agg.lost, 0),
           st.goals_for     = COALESCE(agg.goals_for, 0),
           st.goals_against = COALESCE(agg.goals_against, 0),
           st.points        = COALESCE(agg.points, 0),
           st.yellow_cards  = COALESCE(cards.yc, 0),
           st.red_cards     = COALESCE(cards.rc, 0),
           st.h2h_points    = 0,
           st.h2h_away_goals = 0
     WHERE st.season_id = p_season_id;

    -- Tính chỉ số đối đầu (h2h_points, h2h_away_goals) cho các nhóm đội bằng
    -- Điểm + Hiệu số + Bàn thắng ghi được
    UPDATE standings st
      JOIN (
          SELECT
              s1.team_id,
              COALESCE(SUM(
                  CASE
                      WHEN m.home_team_id = s1.team_id AND m.home_score > m.away_score THEN 3
                      WHEN m.away_team_id = s1.team_id AND m.away_score > m.home_score THEN 3
                      WHEN m.home_score = m.away_score THEN 1
                      ELSE 0
                  END
              ), 0) AS h2h_pts,
              COALESCE(SUM(
                  CASE
                      WHEN m.away_team_id = s1.team_id THEN m.away_score
                      ELSE 0
                  END
              ), 0) AS h2h_ag
          FROM standings s1
          JOIN standings s2
            ON s2.season_id       = s1.season_id
           AND s2.team_id        <> s1.team_id
           AND s2.points          = s1.points
           AND s2.goal_difference = s1.goal_difference
           AND s2.goals_for       = s1.goals_for
          JOIN matches m
            ON m.season_id = s1.season_id
           AND m.status    = 'finished'
           AND (
                (m.home_team_id = s1.team_id AND m.away_team_id = s2.team_id)
             OR (m.away_team_id = s1.team_id AND m.home_team_id = s2.team_id)
           )
         WHERE s1.season_id = p_season_id
         GROUP BY s1.team_id
      ) h ON h.team_id = st.team_id
       SET st.h2h_points     = h.h2h_pts,
           st.h2h_away_goals = h.h2h_ag
     WHERE st.season_id = p_season_id;

    -- Cập nhật thứ hạng chính thức (ROW_NUMBER MySQL 8)
    UPDATE standings st
      JOIN (
          SELECT
              s.team_id,
              ROW_NUMBER() OVER (
                  ORDER BY s.points DESC,
                           s.goal_difference DESC,
                           s.goals_for DESC,
                           s.h2h_points DESC,
                           s.h2h_away_goals DESC,
                           t.team_name ASC
              ) AS rnk
          FROM standings s
          JOIN teams t ON t.team_id = s.team_id
         WHERE s.season_id = p_season_id
      ) r ON r.team_id = st.team_id
       SET st.rank_position = r.rnk
     WHERE st.season_id = p_season_id;
END $$

-- ============================================================================
-- 3. TỰ ĐỘNG TÍNH THẺ PHẠT, BÀN THẮNG & ÁN TREO GIÒ THEO THỨ TỰ VÒNG ĐẤU
--    Luật kỷ luật (đồng bộ với hệ thống Ngoại hạng Em):
--      - 2 thẻ vàng trong 1 trận = thẻ đỏ gián tiếp -> treo giò 1 trận
--      - Thẻ đỏ trực tiếp -> treo giò 3 trận
--      - Thẻ vàng đơn tích lũy:
--          + Đủ 5 thẻ (trong vòng <= 19) -> treo giò 1 trận
--          + Đủ 10 thẻ (trong vòng <= 32) -> treo giò 2 trận
--          + Đủ 15 thẻ (bất kỳ vòng nào) -> treo giò 3 trận
-- ============================================================================

CREATE PROCEDURE sp_recalculate_suspensions(
    IN p_season_id INT UNSIGNED
)
BEGIN
    DECLARE v_done         INT DEFAULT 0;
    DECLARE v_match_id     BIGINT UNSIGNED;
    DECLARE v_round_no     TINYINT UNSIGNED;
    DECLARE v_home_team_id INT UNSIGNED;
    DECLARE v_away_team_id INT UNSIGNED;
    DECLARE v_team_id      INT UNSIGNED;
    DECLARE v_player_id    INT UNSIGNED;
    DECLARE v_side         TINYINT;
    DECLARE v_team_played  SMALLINT UNSIGNED;
    DECLARE v_yellow_m     INT;
    DECLARE v_red_m        INT;
    DECLARE v_goals_m      INT;
    DECLARE v_pen_m        INT;
    DECLARE v_og_m         INT;
    DECLARE v_cur_ban      TINYINT UNSIGNED;
    DECLARE v_cur_y_acc    SMALLINT UNSIGNED;
    DECLARE v_new_ban      TINYINT UNSIGNED;
    DECLARE v_ban_reason   VARCHAR(255);

    DECLARE cur_matches CURSOR FOR
        SELECT match_id, round_no, home_team_id, away_team_id
          FROM matches
         WHERE season_id = p_season_id
           AND status = 'finished'
         ORDER BY round_no ASC, kickoff_time ASC, match_id ASC;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    -- Xóa kết quả tính toán tự động cũ của mùa giải (giữ lại án treo giò manual nếu có)
    DELETE FROM player_suspensions
     WHERE season_id = p_season_id
       AND reason <> 'manual';

    DELETE FROM player_disciplinary_summary
     WHERE season_id = p_season_id;

    -- Khởi tạo dòng tổng hợp cho toàn bộ cầu thủ đã đăng ký mùa giải
    INSERT INTO player_disciplinary_summary (season_id, player_id, team_id)
    SELECT season_id, player_id, team_id
      FROM season_squads
     WHERE season_id = p_season_id;

    -- Duyệt từng trận đã kết thúc theo đúng thứ tự thời gian
    OPEN cur_matches;
    match_loop: LOOP
        FETCH cur_matches INTO v_match_id, v_round_no, v_home_team_id, v_away_team_id;
        IF v_done = 1 THEN
            LEAVE match_loop;
        END IF;

        SET v_side = 1;
        WHILE v_side <= 2 DO
            SET v_team_id = IF(v_side = 1, v_home_team_id, v_away_team_id);

            -- Đếm số trận đội đã đá tính tới trận hiện tại (bao gồm trận này)
            SELECT COUNT(*)
              INTO v_team_played
              FROM matches m
             WHERE m.season_id = p_season_id
               AND m.status = 'finished'
               AND (m.home_team_id = v_team_id OR m.away_team_id = v_team_id)
               AND (m.round_no < v_round_no OR (m.round_no = v_round_no AND m.match_id <= v_match_id));

            -- 1. Cầu thủ đang bị treo giò ở đầu trận này -> trừ 1 trận thi hành án
            UPDATE player_suspensions
               SET served_matches = LEAST(ban_matches, served_matches + 1)
             WHERE season_id = p_season_id
               AND team_id   = v_team_id
               AND reason   <> 'manual'
               AND served_matches < ban_matches;

            -- Cập nhật ban_reason trước khi trừ remaining_ban_matches (MySQL đánh giá SET từ trái sang phải)
            UPDATE player_disciplinary_summary
               SET ban_reason = IF(remaining_ban_matches = 1, NULL, ban_reason),
                   remaining_ban_matches = remaining_ban_matches - 1
             WHERE season_id = p_season_id
               AND team_id   = v_team_id
               AND remaining_ban_matches > 0;

            -- 2. Xử lý sự kiện bàn thắng và thẻ phạt cho các cầu thủ thuộc đội này có sự kiện trong trận
            BEGIN
                DECLARE v_pdone INT DEFAULT 0;
                DECLARE cur_players CURSOR FOR
                    SELECT
                        e.player_id,
                        SUM(CASE WHEN e.event_type = 'yellow_card' THEN 1 ELSE 0 END) AS yc,
                        SUM(CASE WHEN e.event_type = 'red_card' THEN 1 ELSE 0 END) AS rc,
                        SUM(CASE WHEN e.event_type IN ('goal', 'penalty_goal') THEN 1 ELSE 0 END) AS gl,
                        SUM(CASE WHEN e.event_type = 'penalty_goal' THEN 1 ELSE 0 END) AS pg,
                        SUM(CASE WHEN e.event_type = 'own_goal' THEN 1 ELSE 0 END) AS og
                    FROM match_events e
                    WHERE e.match_id = v_match_id
                      AND e.team_id  = v_team_id
                      AND e.event_type IN ('goal', 'penalty_goal', 'own_goal', 'yellow_card', 'red_card')
                    GROUP BY e.player_id;

                DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_pdone = 1;

                OPEN cur_players;
                player_loop: LOOP
                    FETCH cur_players INTO v_player_id, v_yellow_m, v_red_m, v_goals_m, v_pen_m, v_og_m;
                    IF v_pdone = 1 THEN
                        LEAVE player_loop;
                    END IF;

                    SELECT remaining_ban_matches, yellow_cards_accum, ban_reason
                      INTO v_cur_ban, v_cur_y_acc, v_ban_reason
                      FROM player_disciplinary_summary
                     WHERE season_id = p_season_id
                       AND player_id = v_player_id;

                    SET v_new_ban = 0;

                    -- Cộng dồn bàn thắng và tổng số thẻ vàng thực tế
                    UPDATE player_disciplinary_summary
                       SET goals              = goals + v_goals_m,
                           penalty_goals      = penalty_goals + v_pen_m,
                           own_goals          = own_goals + v_og_m,
                           total_yellow_cards = total_yellow_cards + v_yellow_m
                     WHERE season_id = p_season_id
                       AND player_id = v_player_id;

                    -- Xử lý thẻ đỏ gián tiếp (2 vàng trong trận) hoặc thẻ đỏ trực tiếp
                    IF v_yellow_m >= 2 THEN
                        SET v_new_ban = v_new_ban + 1;
                        SET v_ban_reason = '2 thẻ vàng trong trận (thẻ đỏ gián tiếp)';
                        INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                        VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'second_yellow', 1, v_ban_reason);

                        UPDATE player_disciplinary_summary
                           SET red_cards = red_cards + 1
                         WHERE season_id = p_season_id AND player_id = v_player_id;
                    ELSEIF v_red_m >= 1 THEN
                        SET v_new_ban = v_new_ban + 3;
                        SET v_ban_reason = 'Thẻ đỏ trực tiếp';
                        INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                        VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'direct_red', 3, v_ban_reason);

                        UPDATE player_disciplinary_summary
                           SET red_cards = red_cards + 1
                         WHERE season_id = p_season_id AND player_id = v_player_id;
                    END IF;

                    -- Xử lý thẻ vàng đơn tích lũy (khi chỉ nhận đúng 1 thẻ vàng trong trận)
                    IF v_yellow_m = 1 THEN
                        SET v_cur_y_acc = v_cur_y_acc + 1;
                        UPDATE player_disciplinary_summary
                           SET yellow_cards_accum = v_cur_y_acc
                         WHERE season_id = p_season_id AND player_id = v_player_id;

                        IF v_cur_y_acc = 5 AND v_team_played <= 19 THEN
                            SET v_new_ban = v_new_ban + 1;
                            SET v_ban_reason = 'Tích lũy 5 thẻ vàng (trước/đúng vòng 19)';
                            INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                            VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'accum_5_yellow', 1, v_ban_reason);
                        ELSEIF v_cur_y_acc = 10 AND v_team_played <= 32 THEN
                            SET v_new_ban = v_new_ban + 2;
                            SET v_ban_reason = 'Tích lũy 10 thẻ vàng (trước/đúng vòng 32)';
                            INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                            VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'accum_10_yellow', 2, v_ban_reason);
                        ELSEIF v_cur_y_acc = 15 THEN
                            SET v_new_ban = v_new_ban + 3;
                            SET v_ban_reason = 'Tích lũy 15 thẻ vàng';
                            INSERT INTO player_suspensions (season_id, player_id, team_id, source_match_id, reason, ban_matches, notes)
                            VALUES (p_season_id, v_player_id, v_team_id, v_match_id, 'accum_15_yellow', 3, v_ban_reason);
                        END IF;
                    END IF;

                    IF v_new_ban > 0 THEN
                        UPDATE player_disciplinary_summary
                           SET remaining_ban_matches = remaining_ban_matches + v_new_ban,
                               ban_reason = v_ban_reason
                         WHERE season_id = p_season_id
                           AND player_id = v_player_id;
                    END IF;
                END LOOP player_loop;
                CLOSE cur_players;
            END;

            SET v_side = v_side + 1;
        END WHILE;
    END LOOP match_loop;
    CLOSE cur_matches;

    -- Cộng thêm các án treo giò thủ công (manual) đang còn hiệu lực (giữ tính idempotent)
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
           pds.ban_reason = COALESCE(pds.ban_reason, 'Án treo giò thủ công từ ban tổ chức')
     WHERE pds.season_id = p_season_id;
END $$

-- ============================================================================
-- 4. ĐỔI LỊCH THI ĐẤU (KIỂM TRA XUNG ĐỘT TỰ ĐỘNG QUA TRIGGER)
-- ============================================================================

CREATE PROCEDURE sp_reschedule_match(
    IN p_match_id           BIGINT UNSIGNED,
    IN p_kickoff_time       DATETIME,
    IN p_stadium_id         INT UNSIGNED,
    IN p_main_referee_id    INT UNSIGNED,
    IN p_assistant_ref1_id  INT UNSIGNED,
    IN p_assistant_ref2_id  INT UNSIGNED,
    IN p_fourth_official_id INT UNSIGNED
)
BEGIN
    DECLARE v_status VARCHAR(20);

    SELECT status INTO v_status FROM matches WHERE match_id = p_match_id;
    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy trận đấu.';
    END IF;
    IF v_status = 'finished' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không thể đổi lịch trận đấu đã kết thúc.';
    END IF;

    UPDATE matches
       SET kickoff_time       = p_kickoff_time,
           stadium_id         = p_stadium_id,
           main_referee_id    = p_main_referee_id,
           assistant_ref1_id  = p_assistant_ref1_id,
           assistant_ref2_id  = p_assistant_ref2_id,
           fourth_official_id = p_fourth_official_id,
           status             = IF(status = 'postponed', 'scheduled', status)
     WHERE match_id = p_match_id;
END $$

-- ============================================================================
-- 5. GHI NHẬN DIỄN BIẾN & XÁC NHẬN KẾT QUẢ TRẬN ĐẤU
-- ============================================================================

CREATE PROCEDURE sp_record_match_event(
    IN p_match_id          BIGINT UNSIGNED,
    IN p_team_id           INT UNSIGNED,
    IN p_player_id         INT UNSIGNED,
    IN p_related_player_id INT UNSIGNED,
    IN p_event_type        VARCHAR(20),
    IN p_minute            TINYINT UNSIGNED,
    IN p_extra_minute      TINYINT UNSIGNED,
    IN p_notes             VARCHAR(255)
)
BEGIN
    DECLARE v_status VARCHAR(20);

    SELECT status INTO v_status FROM matches WHERE match_id = p_match_id;
    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy trận đấu.';
    END IF;

    -- Tự động chuyển sang trạng thái 'live' nếu ghi sự kiện đầu tiên cho trận 'scheduled'
    IF v_status = 'scheduled' THEN
        UPDATE matches SET status = 'live' WHERE match_id = p_match_id;
    END IF;

    INSERT INTO match_events (
        match_id, team_id, player_id, related_player_id,
        event_type, minute, extra_minute, notes
    )
    VALUES (
        p_match_id, p_team_id, p_player_id, p_related_player_id,
        p_event_type, p_minute, COALESCE(p_extra_minute, 0), p_notes
    );
END $$

CREATE PROCEDURE sp_confirm_match_result(
    IN p_match_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_home_team_id INT UNSIGNED;
    DECLARE v_away_team_id INT UNSIGNED;
    DECLARE v_season_id    INT UNSIGNED;
    DECLARE v_status       VARCHAR(20);

    SELECT season_id, home_team_id, away_team_id, status
      INTO v_season_id, v_home_team_id, v_away_team_id, v_status
      FROM matches
     WHERE match_id = p_match_id;

    IF v_season_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy trận đấu.';
    END IF;
    IF v_status IN ('cancelled', 'postponed') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không thể xác nhận kết quả trận đã hoãn hoặc hủy.';
    END IF;

    -- Đồng bộ lại tỷ số và chốt trạng thái 'finished'
    -- Trigger trg_matches_au sẽ tự động tính lại bảng xếp hạng & treo giò
    UPDATE matches
       SET home_score        = fn_count_match_goals(p_match_id, v_home_team_id),
           away_score        = fn_count_match_goals(p_match_id, v_away_team_id),
           status            = 'finished',
           ticket_sales_open = 0
     WHERE match_id = p_match_id;

    SELECT match_id, home_score, away_score, status
      FROM matches
     WHERE match_id = p_match_id;
END $$

-- ============================================================================
-- 6. QUẢN LÝ BÁN VÉ, GIỮ GHẾ (5 PHÚT, TỐI ĐA 6 VÉ/ĐƠN) & SOÁT VÉ TẠI CỔNG
-- ============================================================================

CREATE PROCEDURE sp_release_expired_holds()
BEGIN
    -- Giải phóng các vé đang giữ đã quá hạn 5 phút
    UPDATE tickets
       SET ticket_status = 'expired'
     WHERE ticket_status = 'held'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at < NOW();

    -- Cập nhật đơn đặt vé hết hạn tương ứng
    UPDATE ticket_orders
       SET payment_status = 'expired'
     WHERE payment_status = 'pending'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at < NOW();
END $$

CREATE PROCEDURE sp_create_ticket_order(
    IN  p_match_id        BIGINT UNSIGNED,
    IN  p_seat_ids_json   JSON,           -- Ví dụ: JSON_ARRAY(101, 102, 103)
    IN  p_customer_id     BIGINT UNSIGNED,
    IN  p_buyer_name      VARCHAR(120),
    IN  p_buyer_phone     VARCHAR(20),
    IN  p_sales_channel   VARCHAR(20),    -- 'online' | 'box_office'
    IN  p_sold_by_staff   VARCHAR(80),
    IN  p_pay_immediately TINYINT(1),     -- 1 = thanh toán ngay, 0 = giữ ghế 5 phút
    OUT p_order_id        BIGINT UNSIGNED,
    OUT p_order_code      VARCHAR(32),
    OUT p_total_amount    DECIMAL(12, 2)
)
BEGIN
    DECLARE v_seat_count    INT DEFAULT 0;
    DECLARE v_idx           INT DEFAULT 0;
    DECLARE v_seat_id       BIGINT UNSIGNED;
    DECLARE v_price         DECIMAL(12, 2);
    DECLARE v_ticket_code   VARCHAR(40);
    DECLARE v_hold_until    DATETIME;
    DECLARE v_existing_lock BIGINT UNSIGNED;
    DECLARE v_sales_open    TINYINT(1);
    DECLARE v_status        VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    -- Xác thực tham số đầu vào
    IF p_sales_channel NOT IN ('online', 'box_office') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kênh bán không hợp lệ (online hoặc box_office).';
    END IF;

    SET v_seat_count = JSON_LENGTH(p_seat_ids_json);
    IF v_seat_count IS NULL OR v_seat_count < 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Vui lòng chọn ít nhất 1 ghế.';
    END IF;
    IF v_seat_count > 6 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mỗi đơn hàng chỉ được mua tối đa 6 vé.';
    END IF;

    -- Giải phóng trước các ghế giữ quá hạn
    CALL sp_release_expired_holds();

    START TRANSACTION;

    SELECT status, ticket_sales_open
      INTO v_status, v_sales_open
      FROM matches
     WHERE match_id = p_match_id
     FOR UPDATE;

    IF v_status IS NULL OR v_status IN ('cancelled', 'postponed', 'finished') OR v_sales_open = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Trận đấu hiện không mở bán vé.';
    END IF;

    SET v_hold_until = IF(p_pay_immediately = 1, NULL, DATE_ADD(NOW(), INTERVAL 10 MINUTE));
    SET p_order_code = CONCAT('ORD-', p_match_id, '-', UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 8)));
    SET p_total_amount = 0.00;

    INSERT INTO ticket_orders (
        order_code, match_id, customer_id, buyer_name, buyer_phone,
        sales_channel, payment_status, total_amount, sold_by_staff,
        hold_expires_at, paid_at
    )
    VALUES (
        p_order_code, p_match_id, p_customer_id, p_buyer_name, p_buyer_phone,
        p_sales_channel,
        IF(p_pay_immediately = 1, 'paid', 'pending'),
        0.00,
        p_sold_by_staff,
        v_hold_until,
        IF(p_pay_immediately = 1, NOW(), NULL)
    );
    SET p_order_id = LAST_INSERT_ID();

    WHILE v_idx < v_seat_count DO
        SET v_seat_id = CAST(JSON_UNQUOTE(JSON_EXTRACT(p_seat_ids_json, CONCAT('$[', v_idx, ']'))) AS UNSIGNED);

        -- Khóa bi quan dòng vé nếu ghế đang được giữ/bán để tránh race condition
        SET v_existing_lock = NULL;
        SELECT ticket_id
          INTO v_existing_lock
          FROM tickets
         WHERE match_id = p_match_id
           AND active_seat_lock = v_seat_id
         LIMIT 1
         FOR UPDATE;

        IF v_existing_lock IS NOT NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Ghế đã được giữ hoặc đã bán. Vui lòng chọn ghế khác.';
        END IF;

        SET v_price = fn_get_ticket_price(p_match_id, v_seat_id);
        IF v_price IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy thông tin giá vé của ghế.';
        END IF;

        SET v_ticket_code = CONCAT('NHE-', p_match_id, '-', v_seat_id, '-', UPPER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 6)));

        INSERT INTO tickets (
            ticket_code, order_id, match_id, seat_id, price,
            ticket_status, hold_expires_at
        )
        VALUES (
            v_ticket_code, p_order_id, p_match_id, v_seat_id, v_price,
            IF(p_pay_immediately = 1, 'valid', 'held'),
            v_hold_until
        );

        SET p_total_amount = p_total_amount + v_price;
        SET v_idx = v_idx + 1;
    END WHILE;

    UPDATE ticket_orders
       SET total_amount = p_total_amount
     WHERE order_id = p_order_id;

    COMMIT;
END $$

CREATE PROCEDURE sp_confirm_order_payment(
    IN p_order_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_exp    DATETIME;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT payment_status, hold_expires_at
      INTO v_status, v_exp
      FROM ticket_orders
     WHERE order_id = p_order_id
     FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt vé.';
    END IF;
    IF v_status <> 'pending' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn hàng không ở trạng thái chờ thanh toán.';
    END IF;
    IF v_exp IS NOT NULL AND v_exp < NOW() THEN
        UPDATE tickets SET ticket_status = 'expired' WHERE order_id = p_order_id AND ticket_status = 'held';
        UPDATE ticket_orders SET payment_status = 'expired' WHERE order_id = p_order_id;
        COMMIT;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Đơn hàng đã hết thời gian giữ ghế (10 phút).';
    END IF;

    UPDATE ticket_orders
       SET payment_status  = 'paid',
           hold_expires_at = NULL,
           paid_at         = NOW()
     WHERE order_id = p_order_id;

    UPDATE tickets
       SET ticket_status   = 'valid',
           hold_expires_at = NULL
     WHERE order_id = p_order_id
       AND ticket_status = 'held';

    COMMIT;
END $$

CREATE PROCEDURE sp_cancel_ticket_order(
    IN p_order_id BIGINT UNSIGNED,
    IN p_refund   TINYINT(1)
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_used   INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT payment_status INTO v_status
      FROM ticket_orders
     WHERE order_id = p_order_id
     FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không tìm thấy đơn đặt vé.';
    END IF;

    SELECT COUNT(*) INTO v_used
      FROM tickets
     WHERE order_id = p_order_id
       AND ticket_status = 'used';

    IF v_used > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Không thể hủy/hoàn đơn hàng đã có vé soát cổng.';
    END IF;

    UPDATE ticket_orders
       SET payment_status = IF(p_refund = 1 AND v_status = 'paid', 'refunded', 'cancelled'),
           hold_expires_at = NULL
     WHERE order_id = p_order_id;

    UPDATE tickets
       SET ticket_status = IF(p_refund = 1 AND ticket_status = 'valid', 'refunded', 'cancelled'),
           hold_expires_at = NULL
     WHERE order_id = p_order_id
       AND ticket_status IN ('held', 'valid');

    COMMIT;
END $$

CREATE PROCEDURE sp_checkin_ticket(
    IN  p_ticket_code VARCHAR(40),
    IN  p_match_id    BIGINT UNSIGNED,
    IN  p_gate_name   VARCHAR(30),
    IN  p_staff_name  VARCHAR(80),
    OUT p_is_valid    TINYINT(1),
    OUT p_message     VARCHAR(255)
)
BEGIN
    DECLARE v_ticket_id BIGINT UNSIGNED;
    DECLARE v_t_match   BIGINT UNSIGNED;
    DECLARE v_t_status  VARCHAR(20);
    DECLARE v_result    VARCHAR(20);
    DECLARE v_code      VARCHAR(40);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET v_code = UPPER(TRIM(p_ticket_code));
    SET p_is_valid = 0;

    START TRANSACTION;

    SELECT ticket_id, match_id, ticket_status
      INTO v_ticket_id, v_t_match, v_t_status
      FROM tickets
     WHERE ticket_code = v_code
     LIMIT 1
     FOR UPDATE;

    IF v_ticket_id IS NULL THEN
        SET v_result = 'not_found';
        SET p_message = 'Không tìm thấy mã vé trong hệ thống.';
    ELSEIF v_t_match <> p_match_id THEN
        SET v_result = 'wrong_match';
        SET p_message = CONCAT('Sai trận đấu: vé này thuộc trận ID=', v_t_match, '.');
    ELSEIF v_t_status = 'held' THEN
        SET v_result = 'unpaid';
        SET p_message = 'Vé đang giữ ghế, chưa hoàn tất thanh toán.';
    ELSEIF v_t_status = 'used' THEN
        SET v_result = 'already_used';
        SET p_message = 'Vé đã được sử dụng để vào sân trước đó.';
    ELSEIF v_t_status <> 'valid' THEN
        SET v_result = 'invalid_status';
        SET p_message = CONCAT('Vé không còn hiệu lực (trạng thái: ', v_t_status, ').');
    ELSE
        UPDATE tickets
           SET ticket_status   = 'used',
               checked_in_at   = NOW(),
               checked_in_gate = p_gate_name,
               checked_in_by   = p_staff_name
         WHERE ticket_id = v_ticket_id;

        SET p_is_valid = 1;
        SET v_result = 'accepted';
        SET p_message = 'Vé hợp lệ, mời khán giả vào sân.';
    END IF;

    INSERT INTO ticket_checkin_logs (
        ticket_code, ticket_id, match_id, gate_name, staff_name, result, message
    )
    VALUES (
        v_code, v_ticket_id, p_match_id, p_gate_name, p_staff_name, v_result, p_message
    );

    COMMIT;
END $$

-- ============================================================================
-- 7. BÁO CÁO DOANH THU VÉ THEO KÊNH BÁN TRONG MÙA GIẢI
-- ============================================================================

CREATE PROCEDURE sp_report_revenue_by_channel(
    IN p_season_id INT UNSIGNED
)
BEGIN
    SELECT
        o.sales_channel                                    AS kenh_ban,
        COUNT(DISTINCT o.order_id)                         AS so_don_hang,
        COUNT(t.ticket_id)                                 AS so_ve_da_ban,
        COALESCE(SUM(t.price), 0)                          AS tong_doanh_thu,
        COALESCE(AVG(t.price), 0)                          AS gia_ve_trung_binh
    FROM ticket_orders o
    JOIN matches m ON m.match_id = o.match_id
    JOIN tickets t ON t.order_id = o.order_id
                  AND t.ticket_status IN ('valid', 'used')
    WHERE m.season_id = p_season_id
      AND o.payment_status = 'paid'
    GROUP BY o.sales_channel
    ORDER BY tong_doanh_thu DESC;
END $$

DELIMITER ;
