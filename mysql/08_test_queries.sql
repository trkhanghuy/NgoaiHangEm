-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 08: Kịch bản kiểm thử ràng buộc nghiệp vụ & truy vấn báo cáo
-- Lưu ý: Các khối test lỗi (xung đột lịch, bán trùng ghế, cầu thủ treo giò)
--        được chú thích sẵn — bỏ comment từng khối để xác minh trigger chặn lỗi.
-- ============================================================================

USE ngoai_hang_em;

-- ============================================================================
-- PHẦN A: XEM TẤT CẢ CÁC BÁO CÁO CHÍNH
-- ============================================================================

-- 1. Bảng xếp hạng hiện tại (sau 2 vòng đấu)
SELECT rank_position, team_name, played, won, drawn, lost,
       goals_for, goals_against, goal_difference, points,
       yellow_cards, red_cards, zone_label
  FROM vw_standings
 WHERE season_id = 1;

-- 2. Báo cáo Vua phá lưới
SELECT rank_pos, full_name, team_name, goals, open_play_goals, penalty_goals, own_goals
  FROM vw_top_scorers
 WHERE season_id = 1
 ORDER BY goals DESC, penalty_goals ASC, full_name ASC
 LIMIT 10;

-- 3. Báo cáo thống kê thẻ phạt theo cầu thủ & theo đội
SELECT full_name, team_name, total_yellow_cards, yellow_cards_accum, red_cards,
       disciplinary_points, remaining_ban_matches, ban_reason
  FROM vw_card_statistics_players
 WHERE season_id = 1
 ORDER BY disciplinary_points DESC;

SELECT team_name, total_yellow_cards, total_red_cards,
       disciplinary_points, suspended_players_count
  FROM vw_card_statistics_teams
 WHERE season_id = 1
 ORDER BY disciplinary_points DESC;

-- 4. Danh sách cầu thủ đang bị treo giò / sắp bị treo giò
SELECT full_name, shirt_number, team_name, yellow_cards_accum, red_cards,
       remaining_ban_matches, eligibility_status, ban_reason
  FROM vw_suspended_players
 WHERE season_id = 1;

-- 5. Báo cáo doanh thu vé theo trận & theo kênh bán
SELECT match_id, round_no, match_label, tickets_sold, tickets_checked_in,
       tickets_held, revenue_online, revenue_box_office, total_revenue
  FROM vw_ticket_revenue_summary
 WHERE season_id = 1
   AND (tickets_sold > 0 OR tickets_held > 0)
 ORDER BY total_revenue DESC;

CALL sp_report_revenue_by_channel(1);

-- 6. Báo cáo tỷ lệ lấp đầy khán đài (ví dụ trận 1 & trận 21)
SELECT round_no, match_label, stand_name, stand_capacity,
       seats_sold, seats_checked_in, occupancy_pct, stand_revenue
  FROM vw_stadium_occupancy
 WHERE match_id IN (1, 6, 21)
 ORDER BY match_id, stand_code;

-- 7. Xem lịch thi đấu Vòng 3 đang mở bán vé
SELECT match_id, round_no, kickoff_time, home_team, away_team,
       stadium_name, main_referee, status, ticket_sales_open
  FROM vw_match_schedule_details
 WHERE round_no = 3
 ORDER BY kickoff_time, match_id;

-- ============================================================================
-- PHẦN B: KIỂM THỬ SOÁT VÉ (HỢP LỆ, DÙNG LẠI, SAI TRẬN, KHÔNG TỒN TẠI)
-- ============================================================================

-- Kiểm tra mã vé hợp lệ nhưng sai trận (vé của match 1 đem soát ở cổng match 21)
SELECT ticket_code INTO @sample_tcode_m1 FROM tickets WHERE match_id = 1 LIMIT 1;
CALL sp_checkin_ticket(@sample_tcode_m1, 21, 'Cổng Bắc', 'NV Soát vé Test', @ok, @msg);
SELECT 'Test sai trận' AS test_case, @ok AS is_valid, @msg AS message;

-- Kiểm tra mã vé không tồn tại
CALL sp_checkin_ticket('NHE-FAKE-999999', 21, 'Cổng Bắc', 'NV Soát vé Test', @ok, @msg);
SELECT 'Test mã không tồn tại' AS test_case, @ok AS is_valid, @msg AS message;

-- Kiểm tra vé đã dùng rồi ở match 1
CALL sp_checkin_ticket(@sample_tcode_m1, 1, 'Cổng Bắc', 'NV Soát vé Test', @ok, @msg);
SELECT 'Test vé đã sử dụng' AS test_case, @ok AS is_valid, @msg AS message;

-- Xem nhật ký soát vé vừa ghi
SELECT ticket_code, match_id, gate_name, result, message, checked_at
  FROM ticket_checkin_logs
 ORDER BY log_id DESC
 LIMIT 10;

-- ============================================================================
-- PHẦN C: KIỂM THỬ CÁC RÀNG BUỘC CHẶN LỖI (BỎ COMMENT TỪNG DÒNG ĐỂ CHẠY THỬ)
-- ============================================================================

-- [TEST 1] Xung đột sân vận động (đổi trận 22 đá cùng sân 1 cách trận 21 dưới 150 phút)
-- CALL sp_reschedule_match(22, '2026-09-12 15:00:00', 1, 1, 2, 3, 4);

-- [TEST 2] Xung đột trọng tài (đổi trận 22 dùng trọng tài 9 trùng giờ với trận 21)
-- CALL sp_reschedule_match(22, '2026-09-12 14:30:00', 2, 9, 2, 3, 4);

-- [TEST 3] Đội chưa đủ 48 giờ nghỉ (trận 21 đá ngày 12/09, trận 11->không; thử chèn trận mới cho đội 1 ngày 13/09)
-- INSERT INTO matches (season_id, round_no, home_team_id, away_team_id, stadium_id, main_referee_id, kickoff_time)
-- VALUES (1, 4, 1, 18, 1, 5, '2026-09-13 18:00:00');

-- [TEST 4] Bán trùng ghế đã bán/đang giữ tại trận 21 (ghế đầu tiên của khán đài Tây sân 1 đã bán)
-- SELECT MIN(s.seat_id) INTO @seat_t1 FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'T';
-- CALL sp_create_ticket_order(21, JSON_ARRAY(@seat_t1), NULL, 'Khách trùng ghế', '0999888777', 'online', NULL, 1, @oid, @ocode, @tot);

-- [TEST 5] Mua quá 6 vé trong một đơn hàng
-- SELECT MIN(s.seat_id) INTO @seat_b1 FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'B';
-- CALL sp_create_ticket_order(21, JSON_ARRAY(@seat_b1+10, @seat_b1+11, @seat_b1+12, @seat_b1+13, @seat_b1+14, @seat_b1+15, @seat_b1+16), NULL, 'Khách mua 7 vé', '0999888778', 'box_office', 'NV 01', 1, @oid, @ocode, @tot);

-- [TEST 6] Ghi sự kiện cho cầu thủ đang bị treo giò (CHE #5 player_id=95 còn treo giò 2 trận ở vòng 3 trận 26: CHE vs LIV)
-- CALL sp_record_match_event(26, 6, 95, NULL, 'goal', 15, 0, 'Thử ghi bàn khi đang bị treo giò');

-- [TEST 7] Giải phóng ghế quá hạn giữ 5 phút (mô phỏng thủ công bằng event procedure)
-- CALL sp_release_expired_holds();
