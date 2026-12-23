-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 04: Hệ thống khung nhìn báo cáo (Reporting Views)
-- Bao gồm: Lịch thi đấu, Bảng xếp hạng, Vua phá lưới, Thống kê thẻ phạt,
--          Danh sách treo giò, Doanh thu vé, Tỷ lệ lấp đầy khán đài
-- ============================================================================

USE ngoai_hang_em;

-- ============================================================================
-- 1. LỊCH THI ĐẤU VÀ KẾT QUẢ CHI TIẾT
-- ============================================================================

CREATE OR REPLACE VIEW vw_match_schedule_details AS
SELECT
    m.match_id,
    s.season_name,
    m.round_no,
    m.kickoff_time,
    m.status,
    ht.team_code          AS home_code,
    ht.team_name          AS home_team,
    m.home_score,
    m.away_score,
    at.team_code          AS away_code,
    at.team_name          AS away_team,
    st.stadium_name,
    st.capacity           AS stadium_capacity,
    rm.full_name          AS main_referee,
    ra1.full_name         AS assistant_ref1,
    ra2.full_name         AS assistant_ref2,
    r4.full_name          AS fourth_official,
    m.ticket_sales_open
FROM matches m
JOIN seasons  s   ON s.season_id   = m.season_id
JOIN teams    ht  ON ht.team_id    = m.home_team_id
JOIN teams    at  ON at.team_id    = m.away_team_id
JOIN stadiums st  ON st.stadium_id = m.stadium_id
JOIN referees rm  ON rm.referee_id = m.main_referee_id
LEFT JOIN referees ra1 ON ra1.referee_id = m.assistant_ref1_id
LEFT JOIN referees ra2 ON ra2.referee_id = m.assistant_ref2_id
LEFT JOIN referees r4  ON r4.referee_id  = m.fourth_official_id;

-- ============================================================================
-- 2. BẢNG XẾP HẠNG CHÍNH THỨC (CÓ PHÂN HẠNG NHÓM)
-- ============================================================================

CREATE OR REPLACE VIEW vw_standings AS
SELECT
    se.season_id,
    se.season_name,
    st.rank_position,
    t.team_code,
    t.team_name,
    st.played,
    st.won,
    st.drawn,
    st.lost,
    st.goals_for,
    st.goals_against,
    st.goal_difference,
    st.points,
    st.yellow_cards,
    st.red_cards,
    CASE
        WHEN st.rank_position BETWEEN 1 AND 4 THEN 'Top 4 (Dự cúp)'
        WHEN st.rank_position >= 18           THEN 'Nhóm xuống hạng'
        ELSE 'An toàn'
    END AS zone_label
FROM standings st
JOIN seasons se ON se.season_id = st.season_id
JOIN teams   t  ON t.team_id    = st.team_id
ORDER BY se.season_id, st.rank_position;

-- ============================================================================
-- 3. BÁO CÁO VUA PHÁ LƯỚI (KHÔNG TÍNH PHẢN LƯỚI NHÀ)
-- ============================================================================

CREATE OR REPLACE VIEW vw_top_scorers AS
SELECT
    pds.season_id,
    se.season_name,
    DENSE_RANK() OVER (
        PARTITION BY pds.season_id
        ORDER BY pds.goals DESC, pds.penalty_goals ASC, p.full_name ASC
    ) AS rank_pos,
    p.player_id,
    p.full_name,
    sq.shirt_number,
    p.position,
    t.team_name,
    pds.goals,
    pds.penalty_goals,
    (pds.goals - pds.penalty_goals) AS open_play_goals,
    pds.own_goals
FROM player_disciplinary_summary pds
JOIN seasons se ON se.season_id = pds.season_id
JOIN players p  ON p.player_id  = pds.player_id
JOIN teams   t  ON t.team_id    = pds.team_id
JOIN season_squads sq
  ON sq.season_id = pds.season_id
 AND sq.player_id = pds.player_id
WHERE pds.goals > 0;

-- ============================================================================
-- 4. THỐNG KÊ THẺ PHẠT THEO CẦU THỦ VÀ THEO ĐỘI
-- ============================================================================

CREATE OR REPLACE VIEW vw_card_statistics_players AS
SELECT
    pds.season_id,
    se.season_name,
    p.player_id,
    p.full_name,
    sq.shirt_number,
    t.team_name,
    pds.total_yellow_cards,
    pds.yellow_cards_accum,
    pds.red_cards,
    (pds.total_yellow_cards + pds.red_cards * 3) AS disciplinary_points,
    pds.remaining_ban_matches,
    pds.ban_reason
FROM player_disciplinary_summary pds
JOIN seasons se ON se.season_id = pds.season_id
JOIN players p  ON p.player_id  = pds.player_id
JOIN teams   t  ON t.team_id    = pds.team_id
JOIN season_squads sq
  ON sq.season_id = pds.season_id
 AND sq.player_id = pds.player_id
WHERE pds.total_yellow_cards > 0 OR pds.red_cards > 0 OR pds.remaining_ban_matches > 0;

CREATE OR REPLACE VIEW vw_card_statistics_teams AS
SELECT
    pds.season_id,
    se.season_name,
    t.team_id,
    t.team_name,
    SUM(pds.total_yellow_cards) AS total_yellow_cards,
    SUM(pds.red_cards)          AS total_red_cards,
    SUM(pds.total_yellow_cards + pds.red_cards * 3) AS disciplinary_points,
    SUM(CASE WHEN pds.remaining_ban_matches > 0 THEN 1 ELSE 0 END) AS suspended_players_count
FROM player_disciplinary_summary pds
JOIN seasons se ON se.season_id = pds.season_id
JOIN teams   t  ON t.team_id    = pds.team_id
GROUP BY pds.season_id, se.season_name, t.team_id, t.team_name;

-- ============================================================================
-- 5. DANH SÁCH CẦU THỦ ĐANG BỊ TREO GIÒ & NGUY CƠ TREO GIÒ
-- ============================================================================

CREATE OR REPLACE VIEW vw_suspended_players AS
SELECT
    pds.season_id,
    se.season_name,
    p.player_id,
    p.full_name,
    sq.shirt_number,
    t.team_name,
    pds.yellow_cards_accum,
    pds.total_yellow_cards,
    pds.red_cards,
    pds.remaining_ban_matches,
    CASE
        WHEN pds.remaining_ban_matches > 0 THEN 'Đang bị treo giò'
        WHEN pds.yellow_cards_accum IN (4, 9, 14) THEN 'Nguy cơ treo giò (thẻ vàng tiếp theo)'
        ELSE 'Được thi đấu'
    END AS eligibility_status,
    pds.ban_reason
FROM player_disciplinary_summary pds
JOIN seasons se ON se.season_id = pds.season_id
JOIN players p  ON p.player_id  = pds.player_id
JOIN teams   t  ON t.team_id    = pds.team_id
JOIN season_squads sq
  ON sq.season_id = pds.season_id
 AND sq.player_id = pds.player_id
WHERE pds.remaining_ban_matches > 0
   OR pds.yellow_cards_accum IN (4, 9, 14);

-- ============================================================================
-- 6. BÁO CÁO DOANH THU VÉ THEO TRẬN, VÒNG & KÊNH BÁN
-- ============================================================================

CREATE OR REPLACE VIEW vw_ticket_revenue_summary AS
SELECT
    m.season_id,
    se.season_name,
    m.match_id,
    m.round_no,
    CONCAT(ht.team_name, ' vs ', at.team_name) AS match_label,
    m.kickoff_time,
    st.stadium_name,
    COUNT(CASE WHEN tk.ticket_status IN ('valid', 'used') THEN 1 END) AS tickets_sold,
    COUNT(CASE WHEN tk.ticket_status = 'used' THEN 1 END)             AS tickets_checked_in,
    COUNT(CASE WHEN tk.ticket_status = 'held' THEN 1 END)             AS tickets_held,
    COALESCE(SUM(CASE WHEN tk.ticket_status IN ('valid', 'used') AND o.sales_channel = 'online'     THEN tk.price END), 0) AS revenue_online,
    COALESCE(SUM(CASE WHEN tk.ticket_status IN ('valid', 'used') AND o.sales_channel = 'box_office' THEN tk.price END), 0) AS revenue_box_office,
    COALESCE(SUM(CASE WHEN tk.ticket_status IN ('valid', 'used')                                    THEN tk.price END), 0) AS total_revenue
FROM matches m
JOIN seasons  se ON se.season_id   = m.season_id
JOIN teams    ht ON ht.team_id     = m.home_team_id
JOIN teams    at ON at.team_id     = m.away_team_id
JOIN stadiums st ON st.stadium_id  = m.stadium_id
LEFT JOIN tickets       tk ON tk.match_id = m.match_id
LEFT JOIN ticket_orders o  ON o.order_id  = tk.order_id
GROUP BY
    m.season_id, se.season_name, m.match_id, m.round_no,
    ht.team_name, at.team_name, m.kickoff_time, st.stadium_name;

-- ============================================================================
-- 7. BÁO CÁO TỶ LỆ LẤP ĐẦY KHÁN ĐÀI THEO TRẬN & TỪNG KHÁN ĐÀI
-- ============================================================================

CREATE OR REPLACE VIEW vw_stadium_occupancy AS
SELECT
    m.season_id,
    se.season_name,
    m.match_id,
    m.round_no,
    CONCAT(ht.team_name, ' vs ', at.team_name) AS match_label,
    st.stadium_name,
    sd.stand_code,
    sd.stand_name,
    COUNT(DISTINCT CASE WHEN s.is_active = 1 THEN s.seat_id END) AS stand_capacity,
    COUNT(DISTINCT CASE WHEN tk.ticket_status IN ('valid', 'used') THEN tk.seat_id END) AS seats_sold,
    COUNT(DISTINCT CASE WHEN tk.ticket_status = 'used' THEN tk.seat_id END) AS seats_checked_in,
    ROUND(
        100.0 * COUNT(DISTINCT CASE WHEN tk.ticket_status IN ('valid', 'used') THEN tk.seat_id END)
        / NULLIF(COUNT(DISTINCT CASE WHEN s.is_active = 1 THEN s.seat_id END), 0),
        2
    ) AS occupancy_pct,
    COALESCE(SUM(CASE WHEN tk.ticket_status IN ('valid', 'used') THEN tk.price ELSE 0 END), 0) AS stand_revenue
FROM matches m
JOIN seasons  se ON se.season_id  = m.season_id
JOIN teams    ht ON ht.team_id    = m.home_team_id
JOIN teams    at ON at.team_id    = m.away_team_id
JOIN stadiums st ON st.stadium_id = m.stadium_id
JOIN stands   sd ON sd.stadium_id = st.stadium_id
LEFT JOIN seats   s  ON s.stand_id = sd.stand_id
LEFT JOIN tickets tk ON tk.match_id = m.match_id
                    AND tk.seat_id  = s.seat_id
                    AND tk.ticket_status IN ('valid', 'used')
GROUP BY
    m.season_id, se.season_name, m.match_id, m.round_no,
    ht.team_name, at.team_name, st.stadium_name,
    sd.stand_code, sd.stand_name;
