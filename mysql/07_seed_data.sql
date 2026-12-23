-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 07: Dữ liệu mẫu (Seed Data) đồng bộ với hệ thống demo Ngoại hạng Em
-- Gồm: 1 mùa giải, 20 sân (736 ghế/sân), 20 đội, 12 trọng tài, 360 cầu thủ,
--      30 trận (vòng 1-2 đã kết thúc có diễn biến & treo giò, vòng 3 mở bán vé)
-- ============================================================================

USE ngoai_hang_em;

-- 1. Mùa giải
INSERT INTO seasons (season_id, season_name, start_date, end_date, total_rounds, status, description)
VALUES (1, '2026-2027', '2026-08-29', '2027-05-30', 38, 'ongoing', 'Mùa giải Ngoại hạng Em 2026-2027 (dữ liệu mô phỏng)');

-- 2. 20 sân vận động
INSERT INTO stadiums (stadium_id, stadium_code, stadium_name, city, address) VALUES
(1,  'STD-ARS', 'Sân Arsenal',           'Hà Nội',       'Số 1 Khu đô thị Bắc'),
(2,  'STD-AVL', 'Sân Aston Villa',       'TP.HCM',       'Số 2 Quận 7'),
(3,  'STD-BOU', 'Sân Bournemouth',       'Đà Nẵng',      'Số 3 Sơn Trà'),
(4,  'STD-BRE', 'Sân Brentford',         'Hải Phòng',    'Số 4 Lê Chân'),
(5,  'STD-BHA', 'Sân Brighton',          'Cần Thơ',      'Số 5 Ninh Kiều'),
(6,  'STD-CHE', 'Sân Chelsea',           'TP.HCM',       'Số 6 Thủ Đức'),
(7,  'STD-COV', 'Sân Coventry City',     'Huế',          'Số 7 Phú Nhuận'),
(8,  'STD-CRY', 'Sân Crystal Palace',    'Hà Nội',       'Số 8 Cầu Giấy'),
(9,  'STD-EVE', 'Sân Everton',           'Bình Dương',   'Số 9 Thủ Dầu Một'),
(10, 'STD-FUL', 'Sân Fulham',            'Đồng Nai',     'Số 10 Biên Hòa'),
(11, 'STD-HUL', 'Sân Hull City',         'Nghệ An',      'Số 11 Vinh'),
(12, 'STD-IPS', 'Sân Ipswich Town',      'Thanh Hóa',    'Số 12 Hạc Thành'),
(13, 'STD-LEE', 'Sân Leeds United',      'Quảng Ninh',   'Số 13 Hạ Long'),
(14, 'STD-LIV', 'Sân Liverpool',         'TP.HCM',       'Số 14 Bình Thạnh'),
(15, 'STD-MCI', 'Sân Manchester City',   'Hà Nội',       'Số 15 Nam Từ Liêm'),
(16, 'STD-MUN', 'Sân Manchester United', 'Hà Nội',       'Số 16 Tây Hồ'),
(17, 'STD-NEW', 'Sân Newcastle',         'Khánh Hòa',    'Số 17 Nha Trang'),
(18, 'STD-NFO', 'Sân Nottingham Forest', 'Lâm Đồng',     'Số 18 Đà Lạt'),
(19, 'STD-SUN', 'Sân Sunderland',        'Bắc Ninh',     'Số 19 Từ Sơn'),
(20, 'STD-TOT', 'Sân Tottenham',         'Đà Nẵng',      'Số 20 Hải Châu');

-- 3. 20 đội bóng
INSERT INTO teams (team_id, team_code, team_name, short_name, home_stadium_id, city, founded_year) VALUES
(1,  'ARS', 'Arsenal',           'Arsenal',       1,  'Hà Nội',     1995),
(2,  'AVL', 'Aston Villa',       'Aston Villa',   2,  'TP.HCM',     1996),
(3,  'BOU', 'Bournemouth',       'Bournemouth',   3,  'Đà Nẵng',    2001),
(4,  'BRE', 'Brentford',         'Brentford',     4,  'Hải Phòng',  1999),
(5,  'BHA', 'Brighton',          'Brighton',      5,  'Cần Thơ',    2002),
(6,  'CHE', 'Chelsea',           'Chelsea',       6,  'TP.HCM',     1994),
(7,  'COV', 'Coventry City',     'Coventry',      7,  'Huế',        1997),
(8,  'CRY', 'Crystal Palace',    'C. Palace',     8,  'Hà Nội',     1998),
(9,  'EVE', 'Everton',           'Everton',       9,  'Bình Dương', 1995),
(10, 'FUL', 'Fulham',            'Fulham',        10, 'Đồng Nai',   2000),
(11, 'HUL', 'Hull City',         'Hull City',     11, 'Nghệ An',    2003),
(12, 'IPS', 'Ipswich Town',      'Ipswich',       12, 'Thanh Hóa',  2004),
(13, 'LEE', 'Leeds United',      'Leeds',         13, 'Quảng Ninh', 1996),
(14, 'LIV', 'Liverpool',         'Liverpool',     14, 'TP.HCM',     1993),
(15, 'MCI', 'Manchester City',   'Man City',      15, 'Hà Nội',     1998),
(16, 'MUN', 'Manchester United', 'Man United',    16, 'Hà Nội',     1992),
(17, 'NEW', 'Newcastle',         'Newcastle',     17, 'Khánh Hòa',  1997),
(18, 'NFO', 'Nottingham Forest', 'Nottingham',    18, 'Lâm Đồng',   2001),
(19, 'SUN', 'Sunderland',        'Sunderland',    19, 'Bắc Ninh',   2005),
(20, 'TOT', 'Tottenham',         'Tottenham',     20, 'Đà Nẵng',    1994);

-- 4. Đăng ký 20 đội vào mùa giải 2026-2027 (trigger tự tạo dòng standings)
INSERT INTO season_teams (season_id, team_id)
SELECT 1, team_id FROM teams ORDER BY team_id;

-- 5. 12 trọng tài
INSERT INTO referees (referee_id, full_name, license_level, date_of_birth, phone, email, status) VALUES
(1,  'Trọng tài Nguyễn An',     'FIFA',     '1984-03-12', '0901000001', 'nguyen.an@nhe.local',     'active'),
(2,  'Trọng tài Trần Khang',    'FIFA',     '1985-07-21', '0901000002', 'tran.khang@nhe.local',    'active'),
(3,  'Trọng tài Lê Quân',       'FIFA',     '1983-11-05', '0901000003', 'le.quan@nhe.local',       'active'),
(4,  'Trọng tài Phạm Đạt',      'FIFA',     '1987-01-18', '0901000004', 'pham.dat@nhe.local',      'active'),
(5,  'Trọng tài Hoàng Hải',     'National', '1988-05-09', '0901000005', 'hoang.hai@nhe.local',     'active'),
(6,  'Trọng tài Vũ Phúc',       'National', '1989-09-14', '0901000006', 'vu.phuc@nhe.local',       'active'),
(7,  'Trọng tài Đặng Khôi',     'National', '1990-02-27', '0901000007', 'dang.khoi@nhe.local',     'active'),
(8,  'Trọng tài Bùi Dũng',      'National', '1986-06-30', '0901000008', 'bui.dung@nhe.local',      'active'),
(9,  'Trọng tài Đỗ Nam',        'National', '1991-12-03', '0901000009', 'do.nam@nhe.local',        'active'),
(10, 'Trọng tài Ngô Vinh',      'National', '1988-08-19', '0901000010', 'ngo.vinh@nhe.local',      'active'),
(11, 'Trọng tài Nguyễn Long',   'Regional', '1992-04-11', '0901000011', 'nguyen.long@nhe.local',   'active'),
(12, 'Trọng tài Trần Minh',     'Regional', '1993-10-25', '0901000012', 'tran.minh@nhe.local',     'active');

-- 6. Sinh khán đài (4 khán đài/sân), 736 ghế/sân và 360 cầu thủ (18 cầu thủ/đội)
DROP PROCEDURE IF EXISTS sp_seed_bootstrap;
DELIMITER $$
CREATE PROCEDURE sp_seed_bootstrap()
BEGIN
    DECLARE v_t INT DEFAULT 1;
    DECLARE v_n INT DEFAULT 1;
    DECLARE v_tname VARCHAR(100);
    DECLARE v_pid INT UNSIGNED;
    DECLARE v_stand_id INT UNSIGNED;
    DECLARE v_hg TINYINT(1);
    DECLARE v_u21 TINYINT(1);
    DECLARE v_pos VARCHAR(2);

    WHILE v_t <= 20 DO
        -- Tạo 4 khán đài theo cấu hình chuẩn Ngoại hạng Em:
        -- Bắc 8x28 (90.000đ), Nam 8x28 (90.000đ), Đông 8x18 (150.000đ), Tây 8x18 (200.000đ)
        INSERT INTO stands (stadium_id, stand_code, stand_name, total_rows, seats_per_row, base_price) VALUES
        (v_t, 'B', 'Khán đài Bắc',  8, 28,  90000.00),
        (v_t, 'N', 'Khán đài Nam',  8, 28,  90000.00),
        (v_t, 'D', 'Khán đài Đông', 8, 18, 150000.00),
        (v_t, 'T', 'Khán đài Tây',  8, 18, 200000.00);

        -- Tạo sơ đồ ghế chi tiết cho từng khán đài của sân
        SET v_stand_id = (SELECT stand_id FROM stands WHERE stadium_id = v_t AND stand_code = 'B');
        CALL sp_populate_stadium_seats(v_stand_id);
        SET v_stand_id = (SELECT stand_id FROM stands WHERE stadium_id = v_t AND stand_code = 'N');
        CALL sp_populate_stadium_seats(v_stand_id);
        SET v_stand_id = (SELECT stand_id FROM stands WHERE stadium_id = v_t AND stand_code = 'D');
        CALL sp_populate_stadium_seats(v_stand_id);
        SET v_stand_id = (SELECT stand_id FROM stands WHERE stadium_id = v_t AND stand_code = 'T');
        CALL sp_populate_stadium_seats(v_stand_id);

        -- Tạo 18 cầu thủ cho đội v_t (player_id = (v_t - 1)*18 + v_n)
        SELECT team_name INTO v_tname FROM teams WHERE team_id = v_t;
        SET v_n = 1;
        WHILE v_n <= 18 DO
            SET v_pid = (v_t - 1) * 18 + v_n;
            SET v_hg  = IF(v_n % 3 = 1, 1, 0);
            SET v_u21 = IF(v_n >= 17, 1, 0);
            SET v_pos = CASE
                WHEN v_n = 1 THEN 'GK'
                WHEN v_n BETWEEN 2 AND 6 THEN 'DF'
                WHEN v_n BETWEEN 7 AND 12 THEN 'MF'
                ELSE 'FW'
            END;

            INSERT INTO players (player_id, full_name, date_of_birth, nationality, position, is_home_grown, is_u21, status)
            VALUES (
                v_pid,
                CONCAT('Cầu thủ ', v_tname, ' ', v_n),
                IF(v_u21 = 1, DATE_ADD('2006-01-01', INTERVAL v_n * 17 DAY), DATE_ADD('1996-01-01', INTERVAL (v_t * 3 + v_n) * 29 DAY)),
                IF(v_hg = 1, 'Vietnam', 'England'),
                v_pos,
                v_hg,
                v_u21,
                'active'
            );

            INSERT INTO season_squads (season_id, team_id, player_id, shirt_number, is_home_grown, is_u21, registered_date, is_active)
            VALUES (1, v_t, v_pid, v_n, v_hg, v_u21, '2026-08-01', 1);

            SET v_n = v_n + 1;
        END WHILE;

        SET v_t = v_t + 1;
    END WHILE;
END $$
DELIMITER ;

CALL sp_seed_bootstrap();
DROP PROCEDURE IF EXISTS sp_seed_bootstrap;

-- 7. Lịch thi đấu 3 vòng đầu (30 trận, không xung đột sân / trọng tài / nghỉ 48h)
--    Ghi chú: 2 trận mỗi khung giờ sử dụng tổ trọng tài rời nhau: {1,2,3,4}, {5,6,7,8}, {9,10,11,12}
INSERT INTO matches (match_id, season_id, round_no, home_team_id, away_team_id, stadium_id, main_referee_id, assistant_ref1_id, assistant_ref2_id, fourth_official_id, kickoff_time, status, ticket_sales_open) VALUES
-- Vòng 1 (2026-08-29 & 2026-08-30)
(1,  1, 1, 1,  20, 1,  1,  2,  3,  4,  '2026-08-29 14:00:00', 'scheduled', 1),
(2,  1, 1, 2,  19, 2,  5,  6,  7,  8,  '2026-08-29 14:00:00', 'scheduled', 1),
(3,  1, 1, 3,  18, 3,  9,  10, 11, 12, '2026-08-29 16:30:00', 'scheduled', 1),
(4,  1, 1, 4,  17, 4,  1,  2,  3,  4,  '2026-08-29 16:30:00', 'scheduled', 1),
(5,  1, 1, 5,  16, 5,  5,  6,  7,  8,  '2026-08-29 19:00:00', 'scheduled', 1),
(6,  1, 1, 6,  15, 6,  9,  10, 11, 12, '2026-08-29 19:00:00', 'scheduled', 1),
(7,  1, 1, 7,  14, 7,  1,  2,  3,  4,  '2026-08-30 14:00:00', 'scheduled', 1),
(8,  1, 1, 8,  13, 8,  5,  6,  7,  8,  '2026-08-30 14:00:00', 'scheduled', 1),
(9,  1, 1, 9,  12, 9,  9,  10, 11, 12, '2026-08-30 16:30:00', 'scheduled', 1),
(10, 1, 1, 10, 11, 10, 1,  2,  3,  4,  '2026-08-30 16:30:00', 'scheduled', 1),
-- Vòng 2 (2026-09-05 & 2026-09-06)
(11, 1, 2, 20, 2,  20, 5,  6,  7,  8,  '2026-09-05 14:00:00', 'scheduled', 1),
(12, 1, 2, 19, 3,  19, 9,  10, 11, 12, '2026-09-05 14:00:00', 'scheduled', 1),
(13, 1, 2, 18, 4,  18, 1,  2,  3,  4,  '2026-09-05 16:30:00', 'scheduled', 1),
(14, 1, 2, 17, 5,  17, 5,  6,  7,  8,  '2026-09-05 16:30:00', 'scheduled', 1),
(15, 1, 2, 16, 6,  16, 9,  10, 11, 12, '2026-09-05 19:00:00', 'scheduled', 1),
(16, 1, 2, 15, 7,  15, 1,  2,  3,  4,  '2026-09-05 19:00:00', 'scheduled', 1),
(17, 1, 2, 14, 8,  14, 5,  6,  7,  8,  '2026-09-06 14:00:00', 'scheduled', 1),
(18, 1, 2, 13, 9,  13, 9,  10, 11, 12, '2026-09-06 14:00:00', 'scheduled', 1),
(19, 1, 2, 12, 10, 12, 1,  2,  3,  4,  '2026-09-06 16:30:00', 'scheduled', 1),
(20, 1, 2, 11, 1,  11, 5,  6,  7,  8,  '2026-09-06 16:30:00', 'scheduled', 1),
-- Vòng 3 (2026-09-12 & 2026-09-13 - sắp diễn ra, đang mở bán vé)
(21, 1, 3, 1,  19, 1,  9,  10, 11, 12, '2026-09-12 14:00:00', 'scheduled', 1),
(22, 1, 3, 2,  18, 2,  1,  2,  3,  4,  '2026-09-12 14:00:00', 'scheduled', 1),
(23, 1, 3, 3,  17, 3,  5,  6,  7,  8,  '2026-09-12 16:30:00', 'scheduled', 1),
(24, 1, 3, 4,  16, 4,  9,  10, 11, 12, '2026-09-12 16:30:00', 'scheduled', 1),
(25, 1, 3, 5,  15, 5,  1,  2,  3,  4,  '2026-09-12 19:00:00', 'scheduled', 1),
(26, 1, 3, 6,  14, 6,  5,  6,  7,  8,  '2026-09-12 19:00:00', 'scheduled', 1),
(27, 1, 3, 7,  13, 7,  9,  10, 11, 12, '2026-09-13 14:00:00', 'scheduled', 1),
(28, 1, 3, 8,  12, 8,  1,  2,  3,  4,  '2026-09-13 14:00:00', 'scheduled', 1),
(29, 1, 3, 9,  11, 9,  5,  6,  7,  8,  '2026-09-13 16:30:00', 'scheduled', 1),
(30, 1, 3, 20, 10, 20, 9,  10, 11, 12, '2026-09-13 16:30:00', 'scheduled', 1);

-- 8. Khách hàng mẫu và đơn vé mẫu (trước khi chốt kết quả vòng 1 & 2)
INSERT INTO customers (customer_id, full_name, email, phone) VALUES
(1, 'Nguyễn Minh Tuấn', 'tuan.nguyen@example.com', '0912345678'),
(2, 'Trần Thu Hà',      'ha.tran@example.com',     '0912345679'),
(3, 'Lê Hoàng Nam',     'nam.le@example.com',      '0912345680'),
(4, 'Phạm Gia Bảo',     'bao.pham@example.com',    '0912345681');

-- Ghi giá đặc biệt cho trận cầu tâm điểm Vòng 3: Arsenal vs Sunderland (match_id = 21) khán đài Tây
INSERT INTO match_price_tiers (match_id, stand_id, price)
SELECT 21, stand_id, 250000.00
  FROM stands
 WHERE stadium_id = 1 AND stand_code = 'T';

-- Helper tạo vé mẫu và soát vé thực tế
DROP PROCEDURE IF EXISTS sp_seed_tickets;
DELIMITER $$
CREATE PROCEDURE sp_seed_tickets()
BEGIN
    DECLARE v_oid BIGINT UNSIGNED;
    DECLARE v_ocode VARCHAR(32);
    DECLARE v_tot DECIMAL(12,2);
    DECLARE v_ok TINYINT(1);
    DECLARE v_msg VARCHAR(255);
    DECLARE v_tcode VARCHAR(40);
    DECLARE v_s_b BIGINT UNSIGNED;
    DECLARE v_s_d BIGINT UNSIGNED;
    DECLARE v_s_t BIGINT UNSIGNED;

    -- Lấy seat_id mẫu tại sân 1 (Arsenal - match 1 & match 21)
    SELECT MIN(s.seat_id) INTO v_s_b FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'B';
    SELECT MIN(s.seat_id) INTO v_s_d FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'D';
    SELECT MIN(s.seat_id) INTO v_s_t FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'T';

    -- Match 1 (ARS vs TOT): 4 vé online (khán đài Bắc), 2 vé tại quầy (khán đài Tây)
    CALL sp_create_ticket_order(1, JSON_ARRAY(v_s_b, v_s_b+1, v_s_b+2, v_s_b+3), 1, 'Nguyễn Minh Tuấn', '0912345678', 'online', NULL, 1, v_oid, v_ocode, v_tot);
    CALL sp_create_ticket_order(1, JSON_ARRAY(v_s_t, v_s_t+1), 2, 'Trần Thu Hà', '0912345679', 'box_office', 'NV Quầy 01', 1, v_oid, v_ocode, v_tot);

    -- Soát vé 4 vé đã vào sân ở match 1
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 1 AND seat_id = v_s_b;
    CALL sp_checkin_ticket(v_tcode, 1, 'Cổng Bắc A', 'Soát vé 01', v_ok, v_msg);
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 1 AND seat_id = v_s_b + 1;
    CALL sp_checkin_ticket(v_tcode, 1, 'Cổng Bắc A', 'Soát vé 01', v_ok, v_msg);
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 1 AND seat_id = v_s_t;
    CALL sp_checkin_ticket(v_tcode, 1, 'Cổng VIP Tây', 'Soát vé 02', v_ok, v_msg);
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 1 AND seat_id = v_s_t + 1;
    CALL sp_checkin_ticket(v_tcode, 1, 'Cổng VIP Tây', 'Soát vé 02', v_ok, v_msg);

    -- Match 6 (CHE vs MCI - sân 6): 3 vé online khán đài Đông, 2 vé tại quầy khán đài Bắc
    SELECT MIN(s.seat_id) INTO v_s_b FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 6 AND st.stand_code = 'B';
    SELECT MIN(s.seat_id) INTO v_s_d FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 6 AND st.stand_code = 'D';
    CALL sp_create_ticket_order(6, JSON_ARRAY(v_s_d, v_s_d+1, v_s_d+2), 3, 'Lê Hoàng Nam', '0912345680', 'online', NULL, 1, v_oid, v_ocode, v_tot);
    CALL sp_create_ticket_order(6, JSON_ARRAY(v_s_b, v_s_b+1), 4, 'Phạm Gia Bảo', '0912345681', 'box_office', 'NV Quầy 02', 1, v_oid, v_ocode, v_tot);
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 6 AND seat_id = v_s_d;
    CALL sp_checkin_ticket(v_tcode, 6, 'Cổng Đông', 'Soát vé 03', v_ok, v_msg);
    SELECT ticket_code INTO v_tcode FROM tickets WHERE match_id = 6 AND seat_id = v_s_d + 1;
    CALL sp_checkin_ticket(v_tcode, 6, 'Cổng Đông', 'Soát vé 03', v_ok, v_msg);

    -- Match 21 (Vòng 3 sắp đá: ARS vs SUN - sân 1): bán online + tại quầy + 1 đơn đang giữ ghế 5 phút
    SELECT MIN(s.seat_id) INTO v_s_b FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'B';
    SELECT MIN(s.seat_id) INTO v_s_d FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'D';
    SELECT MIN(s.seat_id) INTO v_s_t FROM seats s JOIN stands st ON st.stand_id = s.stand_id WHERE st.stadium_id = 1 AND st.stand_code = 'T';
    CALL sp_create_ticket_order(21, JSON_ARRAY(v_s_t, v_s_t+1, v_s_t+2), 1, 'Nguyễn Minh Tuấn', '0912345678', 'online', NULL, 1, v_oid, v_ocode, v_tot);
    CALL sp_create_ticket_order(21, JSON_ARRAY(v_s_d, v_s_d+1), 2, 'Trần Thu Hà', '0912345679', 'box_office', 'NV Quầy 01', 1, v_oid, v_ocode, v_tot);
    CALL sp_create_ticket_order(21, JSON_ARRAY(v_s_b, v_s_b+1), 3, 'Lê Hoàng Nam', '0912345680', 'online', NULL, 0, v_oid, v_ocode, v_tot);
END $$
DELIMITER ;

CALL sp_seed_tickets();
DROP PROCEDURE IF EXISTS sp_seed_tickets;

-- 9. Ghi diễn biến và xác nhận kết quả Vòng 1 (10 trận)
--    player_id của đội T số áo N = (T - 1) * 18 + N
--    Match 1: ARS(1) 3 - 1 TOT(20) | ARS #4 nhận 2 thẻ vàng -> đỏ gián tiếp (treo 1 trận)
CALL sp_record_match_event(1, 1,  14, 10, 'goal',         12, 0, 'Cú sút xa mở tỷ số');
CALL sp_record_match_event(1, 20, 357, NULL, 'goal',      28, 0, NULL);
CALL sp_record_match_event(1, 1,  4,  NULL, 'yellow_card',34, 0, 'Phạm lỗi chiến thuật');
CALL sp_record_match_event(1, 1,  15, NULL, 'penalty_goal', 51, 0, 'Phạt đền thành công');
CALL sp_record_match_event(1, 1,  14, 16, 'sub_out',      45, 0, 'Thay người giữa hiệp');
CALL sp_record_match_event(1, 1,  4,  NULL, 'yellow_card',68, 0, 'Thẻ vàng thứ hai - rời sân');
CALL sp_record_match_event(1, 1,  13, NULL, 'goal',       84, 0, NULL);
CALL sp_confirm_match_result(1);

--    Match 2: AVL(2) 1 - 1 SUN(19)
CALL sp_record_match_event(2, 2,  32, NULL, 'goal',       22, 0, NULL);
CALL sp_record_match_event(2, 19, 340, NULL, 'goal',      60, 0, NULL);
CALL sp_record_match_event(2, 2,  21, NULL, 'yellow_card',40, 0, NULL);
CALL sp_confirm_match_result(2);

--    Match 3: BOU(3) 0 - 2 NFO(18)
CALL sp_record_match_event(3, 18, 321, NULL, 'goal',      18, 0, NULL);
CALL sp_record_match_event(3, 18, 321, NULL, 'goal',      72, 0, NULL);
CALL sp_confirm_match_result(3);

--    Match 4: BRE(4) 2 - 1 NEW(17)
CALL sp_record_match_event(4, 4,  68, NULL, 'goal',       11, 0, NULL);
CALL sp_record_match_event(4, 17, 302, NULL, 'goal',      39, 0, NULL);
CALL sp_record_match_event(4, 4,  69, NULL, 'goal',       77, 0, NULL);
CALL sp_confirm_match_result(4);

--    Match 5: BHA(5) 1 - 3 MUN(16)
CALL sp_record_match_event(5, 16, 285, NULL, 'goal',      15, 0, NULL);
CALL sp_record_match_event(5, 16, 286, NULL, 'goal',      33, 0, NULL);
CALL sp_record_match_event(5, 5,  86, NULL, 'goal',       54, 0, NULL);
CALL sp_record_match_event(5, 16, 285, NULL, 'goal',      88, 0, NULL);
CALL sp_confirm_match_result(5);

--    Match 6: CHE(6) 1 - 2 MCI(15) | CHE #5 (player_id=95) nhận thẻ đỏ trực tiếp -> treo 3 trận
CALL sp_record_match_event(6, 15, 267, NULL, 'goal',      19, 0, NULL);
CALL sp_record_match_event(6, 6,  104, NULL, 'goal',      41, 0, NULL);
CALL sp_record_match_event(6, 6,  95,  NULL, 'red_card',  63, 0, 'Thẻ đỏ trực tiếp - phạm lỗi thô bạo');
CALL sp_record_match_event(6, 15, 267, NULL, 'goal',      79, 0, NULL);
CALL sp_confirm_match_result(6);

--    Match 7: COV(7) 0 - 3 LIV(14)
CALL sp_record_match_event(7, 14, 249, NULL, 'goal',      20, 0, NULL);
CALL sp_record_match_event(7, 14, 250, NULL, 'goal',      49, 0, NULL);
CALL sp_record_match_event(7, 7,  111, NULL, 'own_goal',  75, 0, 'Đá phản lưới nhà');
CALL sp_confirm_match_result(7);

--    Match 8: CRY(8) 2 - 2 LEE(13)
CALL sp_record_match_event(8, 8,  140, NULL, 'goal',      10, 0, NULL);
CALL sp_record_match_event(8, 13, 231, NULL, 'goal',      30, 0, NULL);
CALL sp_record_match_event(8, 8,  141, NULL, 'goal',      61, 0, NULL);
CALL sp_record_match_event(8, 13, 231, NULL, 'goal',      89, 0, NULL);
CALL sp_confirm_match_result(8);

--    Match 9: EVE(9) 1 - 0 IPS(12)
CALL sp_record_match_event(9, 9,  158, NULL, 'goal',      58, 0, NULL);
CALL sp_record_match_event(9, 12, 202, NULL, 'yellow_card', 71, 0, NULL);
CALL sp_confirm_match_result(9);

--    Match 10: FUL(10) 2 - 0 HUL(11)
CALL sp_record_match_event(10, 10, 176, NULL, 'goal',     25, 0, NULL);
CALL sp_record_match_event(10, 10, 177, NULL, 'goal',     66, 0, NULL);
CALL sp_confirm_match_result(10);

-- 10. Ghi diễn biến và xác nhận kết quả Vòng 2 (10 trận)
--     Lưu ý: ARS #4 (player_id=4) và CHE #5 (player_id=95) đang bị treo giò -> KHÔNG thi đấu vòng 2!
--     Match 11: TOT(20) 2 - 1 AVL(2) | AVL #3 (player_id=21) nhận thẻ đỏ trực tiếp -> treo 3 trận
CALL sp_record_match_event(11, 20, 357, NULL, 'goal',     14, 0, NULL);
CALL sp_record_match_event(11, 2,  32,  NULL, 'goal',     37, 0, NULL);
CALL sp_record_match_event(11, 2,  21,  NULL, 'red_card', 55, 0, 'Thẻ đỏ trực tiếp');
CALL sp_record_match_event(11, 20, 358, NULL, 'goal',     80, 0, NULL);
CALL sp_confirm_match_result(11);

--     Match 12: SUN(19) 1 - 1 BOU(3)
CALL sp_record_match_event(12, 19, 340, NULL, 'goal',     29, 0, NULL);
CALL sp_record_match_event(12, 3,  50,  NULL, 'goal',     74, 0, NULL);
CALL sp_confirm_match_result(12);

--     Match 13: NFO(18) 1 - 0 BRE(4)
CALL sp_record_match_event(13, 18, 321, NULL, 'goal',     62, 0, NULL);
CALL sp_confirm_match_result(13);

--     Match 14: NEW(17) 3 - 1 BHA(5)
CALL sp_record_match_event(14, 17, 302, NULL, 'goal',     16, 0, NULL);
CALL sp_record_match_event(14, 17, 303, NULL, 'goal',     42, 0, NULL);
CALL sp_record_match_event(14, 5,  86,  NULL, 'goal',     59, 0, NULL);
CALL sp_record_match_event(14, 17, 302, NULL, 'goal',     83, 0, NULL);
CALL sp_confirm_match_result(14);

--     Match 15: MUN(16) 2 - 2 CHE(6) (CHE #5 player_id=95 nghỉ thi đấu chấp hành án)
CALL sp_record_match_event(15, 16, 285, NULL, 'goal',     21, 0, NULL);
CALL sp_record_match_event(15, 6,  104, NULL, 'goal',     38, 0, NULL);
CALL sp_record_match_event(15, 16, 285, NULL, 'goal',     57, 0, NULL);
CALL sp_record_match_event(15, 6,  105, NULL, 'goal',     85, 0, NULL);
CALL sp_confirm_match_result(15);

--     Match 16: MCI(15) 3 - 0 COV(7)
CALL sp_record_match_event(16, 15, 267, NULL, 'goal',     12, 0, NULL);
CALL sp_record_match_event(16, 15, 267, NULL, 'goal',     44, 0, NULL);
CALL sp_record_match_event(16, 15, 268, NULL, 'goal',     70, 0, NULL);
CALL sp_confirm_match_result(16);

--     Match 17: LIV(14) 2 - 1 CRY(8)
CALL sp_record_match_event(17, 14, 249, NULL, 'goal',     23, 0, NULL);
CALL sp_record_match_event(17, 8,  140, NULL, 'goal',     51, 0, NULL);
CALL sp_record_match_event(17, 14, 249, NULL, 'penalty_goal', 86, 0, NULL);
CALL sp_confirm_match_result(17);

--     Match 18: LEE(13) 0 - 1 EVE(9)
CALL sp_record_match_event(18, 9,  158, NULL, 'goal',     67, 0, NULL);
CALL sp_confirm_match_result(18);

--     Match 19: IPS(12) 1 - 1 FUL(10)
CALL sp_record_match_event(19, 12, 213, NULL, 'goal',     36, 0, NULL);
CALL sp_record_match_event(19, 10, 176, NULL, 'goal',     78, 0, NULL);
CALL sp_confirm_match_result(19);

--     Match 20: HUL(11) 0 - 2 ARS(1) (ARS #4 player_id=4 đã nghỉ hết 1 trận treo giò)
CALL sp_record_match_event(20, 1,  13,  NULL, 'goal',     31, 0, NULL);
CALL sp_record_match_event(20, 1,  15,  NULL, 'goal',     76, 0, NULL);
CALL sp_confirm_match_result(20);
