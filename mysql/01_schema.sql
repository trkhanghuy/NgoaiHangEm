-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 01: Khởi tạo cơ sở dữ liệu và lược đồ bảng (MySQL 8.0.16+)
-- Engine: InnoDB | Charset: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS ngoai_hang_em
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE ngoai_hang_em;

-- Bật chế độ SQL nghiêm ngặt cho phiên làm việc
SET NAMES utf8mb4;
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Xóa bảng theo thứ tự ngược phụ thuộc khóa ngoại khi cài đặt lại
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS ticket_checkin_logs;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS ticket_orders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS match_price_tiers;
DROP TABLE IF EXISTS player_suspensions;
DROP TABLE IF EXISTS player_disciplinary_summary;
DROP TABLE IF EXISTS standings;
DROP TABLE IF EXISTS match_events;
DROP TABLE IF EXISTS matches;
DROP TABLE IF EXISTS referees;
DROP TABLE IF EXISTS season_squads;
DROP TABLE IF EXISTS players;
DROP TABLE IF EXISTS season_teams;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS seats;
DROP TABLE IF EXISTS stands;
DROP TABLE IF EXISTS stadiums;
DROP TABLE IF EXISTS seasons;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. NHÓM BẢNG QUẢN LÝ TẬP TRUNG: MÙA GIẢI, SÂN, KHÁN ĐÀI, GHẾ
-- ============================================================================

CREATE TABLE seasons (
    season_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    season_name      VARCHAR(50) NOT NULL,
    start_date       DATE NOT NULL,
    end_date         DATE NOT NULL,
    total_rounds     TINYINT UNSIGNED NOT NULL DEFAULT 38,
    status           ENUM('upcoming', 'ongoing', 'completed') NOT NULL DEFAULT 'upcoming',
    description      VARCHAR(255) NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_seasons_name UNIQUE (season_name),
    CONSTRAINT chk_seasons_dates CHECK (end_date > start_date),
    CONSTRAINT chk_seasons_rounds CHECK (total_rounds BETWEEN 1 AND 60)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh mục mùa giải';

CREATE TABLE stadiums (
    stadium_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    stadium_code     VARCHAR(20) NOT NULL,
    stadium_name     VARCHAR(120) NOT NULL,
    city             VARCHAR(80) NOT NULL,
    address          VARCHAR(255) NULL,
    capacity         INT UNSIGNED NOT NULL DEFAULT 0,
    is_active        TINYINT(1) NOT NULL DEFAULT 1,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_stadiums_code UNIQUE (stadium_code),
    CONSTRAINT uq_stadiums_name UNIQUE (stadium_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh mục sân vận động';

CREATE TABLE stands (
    stand_id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    stadium_id       INT UNSIGNED NOT NULL,
    stand_code       VARCHAR(10) NOT NULL,
    stand_name       VARCHAR(50) NOT NULL,
    total_rows       SMALLINT UNSIGNED NOT NULL,
    seats_per_row    SMALLINT UNSIGNED NOT NULL,
    base_price       DECIMAL(12, 2) NOT NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stands_stadium_code UNIQUE (stadium_id, stand_code),
    CONSTRAINT uq_stands_stadium_name UNIQUE (stadium_id, stand_name),
    CONSTRAINT chk_stands_dims CHECK (total_rows > 0 AND seats_per_row > 0),
    CONSTRAINT chk_stands_price CHECK (base_price > 0),
    CONSTRAINT fk_stands_stadium
        FOREIGN KEY (stadium_id) REFERENCES stadiums (stadium_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Khán đài của từng sân (Bắc, Nam, Đông, Tây)';

CREATE TABLE seats (
    seat_id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    stand_id         INT UNSIGNED NOT NULL,
    row_num          SMALLINT UNSIGNED NOT NULL,
    col_num          SMALLINT UNSIGNED NOT NULL,
    seat_label       VARCHAR(25) GENERATED ALWAYS AS (CONCAT('H', row_num, '-G', col_num)) STORED,
    seat_type        ENUM('standard', 'vip', 'accessible') NOT NULL DEFAULT 'standard',
    is_active        TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_seats_position UNIQUE (stand_id, row_num, col_num),
    CONSTRAINT chk_seats_pos CHECK (row_num > 0 AND col_num > 0),
    CONSTRAINT fk_seats_stand
        FOREIGN KEY (stand_id) REFERENCES stands (stand_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Chi tiết từng ghế ngồi trong khán đài';

-- ============================================================================
-- 2. NHÓM BẢNG ĐỘI BÓNG, CẦU THỦ, ĐĂNG KÝ MÙA GIẢI, TRỌNG TÀI
-- ============================================================================

CREATE TABLE teams (
    team_id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    team_code        VARCHAR(10) NOT NULL,
    team_name        VARCHAR(100) NOT NULL,
    short_name       VARCHAR(40) NOT NULL,
    home_stadium_id  INT UNSIGNED NOT NULL,
    city             VARCHAR(80) NOT NULL,
    founded_year     SMALLINT UNSIGNED NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_teams_code UNIQUE (team_code),
    CONSTRAINT uq_teams_name UNIQUE (team_name),
    CONSTRAINT fk_teams_stadium
        FOREIGN KEY (home_stadium_id) REFERENCES stadiums (stadium_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh mục đội bóng / câu lạc bộ';

CREATE TABLE season_teams (
    season_id        INT UNSIGNED NOT NULL,
    team_id          INT UNSIGNED NOT NULL,
    registered_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (season_id, team_id),
    CONSTRAINT fk_season_teams_season
        FOREIGN KEY (season_id) REFERENCES seasons (season_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_season_teams_team
        FOREIGN KEY (team_id) REFERENCES teams (team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh sách đội tham gia từng mùa giải';

CREATE TABLE players (
    player_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name        VARCHAR(120) NOT NULL,
    date_of_birth    DATE NOT NULL,
    nationality      VARCHAR(60) NOT NULL DEFAULT 'Vietnam',
    position         ENUM('GK', 'DF', 'MF', 'FW') NOT NULL,
    is_home_grown    TINYINT(1) NOT NULL DEFAULT 0,
    is_u21           TINYINT(1) NOT NULL DEFAULT 0,
    status           ENUM('active', 'injured', 'transferred', 'retired') NOT NULL DEFAULT 'active',
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_players_name (full_name),
    INDEX idx_players_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Hồ sơ cầu thủ';

CREATE TABLE season_squads (
    squad_id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    season_id        INT UNSIGNED NOT NULL,
    team_id          INT UNSIGNED NOT NULL,
    player_id        INT UNSIGNED NOT NULL,
    shirt_number     TINYINT UNSIGNED NOT NULL,
    is_home_grown    TINYINT(1) NOT NULL DEFAULT 0,
    is_u21           TINYINT(1) NOT NULL DEFAULT 0,
    registered_date  DATE NOT NULL,
    is_active        TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_squad_season_player UNIQUE (season_id, player_id),
    CONSTRAINT uq_squad_team_number UNIQUE (season_id, team_id, shirt_number),
    CONSTRAINT chk_squad_number CHECK (shirt_number BETWEEN 1 AND 99),
    CONSTRAINT fk_squad_season_team
        FOREIGN KEY (season_id, team_id) REFERENCES season_teams (season_id, team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_squad_player
        FOREIGN KEY (player_id) REFERENCES players (player_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_squad_lookup (season_id, team_id, is_active, is_u21, is_home_grown)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Đăng ký cầu thủ theo đội và mùa giải (giới hạn 25 senior, 17 ngoài diện Home Grown)';

CREATE TABLE referees (
    referee_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name        VARCHAR(120) NOT NULL,
    license_level    ENUM('FIFA', 'National', 'Regional') NOT NULL DEFAULT 'National',
    date_of_birth    DATE NULL,
    phone            VARCHAR(20) NULL,
    email            VARCHAR(120) NULL,
    status           ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_referees_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Danh mục trọng tài';

-- ============================================================================
-- 3. NHÓM BẢNG LỊCH THI ĐẤU, KẾT QUẢ & DIỄN BIẾN TRẬN ĐẤU
-- ============================================================================

CREATE TABLE matches (
    match_id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    season_id           INT UNSIGNED NOT NULL,
    round_no            TINYINT UNSIGNED NOT NULL,
    home_team_id        INT UNSIGNED NOT NULL,
    away_team_id        INT UNSIGNED NOT NULL,
    stadium_id          INT UNSIGNED NOT NULL,
    main_referee_id     INT UNSIGNED NOT NULL,
    assistant_ref1_id   INT UNSIGNED NULL,
    assistant_ref2_id   INT UNSIGNED NULL,
    fourth_official_id  INT UNSIGNED NULL,
    kickoff_time        DATETIME NOT NULL,
    slot_duration_min   SMALLINT UNSIGNED NOT NULL DEFAULT 150,
    home_score          TINYINT UNSIGNED NOT NULL DEFAULT 0,
    away_score          TINYINT UNSIGNED NOT NULL DEFAULT 0,
    status              ENUM('scheduled', 'live', 'finished', 'postponed', 'cancelled') NOT NULL DEFAULT 'scheduled',
    ticket_sales_open   TINYINT(1) NOT NULL DEFAULT 1,
    notes               VARCHAR(255) NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_matches_pairing UNIQUE (season_id, home_team_id, away_team_id),
    CONSTRAINT chk_matches_distinct_teams CHECK (home_team_id <> away_team_id),
    CONSTRAINT chk_matches_round CHECK (round_no BETWEEN 1 AND 60),
    CONSTRAINT chk_matches_duration CHECK (slot_duration_min BETWEEN 90 AND 300),
    CONSTRAINT fk_matches_home_st
        FOREIGN KEY (season_id, home_team_id) REFERENCES season_teams (season_id, team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_away_st
        FOREIGN KEY (season_id, away_team_id) REFERENCES season_teams (season_id, team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_stadium
        FOREIGN KEY (stadium_id) REFERENCES stadiums (stadium_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_main_ref
        FOREIGN KEY (main_referee_id) REFERENCES referees (referee_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_ar1
        FOREIGN KEY (assistant_ref1_id) REFERENCES referees (referee_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_ar2
        FOREIGN KEY (assistant_ref2_id) REFERENCES referees (referee_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_matches_fourth
        FOREIGN KEY (fourth_official_id) REFERENCES referees (referee_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_matches_season_round (season_id, round_no, kickoff_time),
    INDEX idx_matches_stadium_time (stadium_id, kickoff_time, status),
    INDEX idx_matches_mainref_time (main_referee_id, kickoff_time, status),
    INDEX idx_matches_home_time (home_team_id, kickoff_time, status),
    INDEX idx_matches_away_time (away_team_id, kickoff_time, status),
    INDEX idx_matches_status_time (status, kickoff_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Lịch thi đấu và kết quả trận đấu';

CREATE TABLE match_events (
    event_id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    match_id           BIGINT UNSIGNED NOT NULL,
    team_id            INT UNSIGNED NOT NULL,
    player_id          INT UNSIGNED NOT NULL,
    related_player_id  INT UNSIGNED NULL COMMENT 'Cầu thủ vào sân (nếu sub_out) hoặc kiến tạo (nếu goal)',
    event_type         ENUM('goal', 'penalty_goal', 'own_goal', 'yellow_card', 'red_card', 'sub_out') NOT NULL,
    minute             TINYINT UNSIGNED NOT NULL,
    extra_minute       TINYINT UNSIGNED NOT NULL DEFAULT 0,
    notes              VARCHAR(255) NULL,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_events_minute CHECK (minute BETWEEN 1 AND 120),
    CONSTRAINT chk_events_extra CHECK (extra_minute BETWEEN 0 AND 20),
    CONSTRAINT fk_events_match
        FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_events_team
        FOREIGN KEY (team_id) REFERENCES teams (team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_events_player
        FOREIGN KEY (player_id) REFERENCES players (player_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_events_related_player
        FOREIGN KEY (related_player_id) REFERENCES players (player_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_events_match_time (match_id, minute, extra_minute),
    INDEX idx_events_player_type (player_id, event_type),
    INDEX idx_events_team_type (team_id, event_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Diễn biến trận đấu: bàn thắng, thẻ phạt, thay người';

-- ============================================================================
-- 4. NHÓM BẢNG BẢNG XẾP HẠNG & KỶ LUẬT / TREO GIÒ (TỰ ĐỘNG CẬP NHẬT)
-- ============================================================================

CREATE TABLE standings (
    season_id          INT UNSIGNED NOT NULL,
    team_id            INT UNSIGNED NOT NULL,
    played             SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    won                SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    drawn              SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    lost               SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    goals_for          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    goals_against      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    goal_difference    SMALLINT GENERATED ALWAYS AS (CAST(goals_for AS SIGNED) - CAST(goals_against AS SIGNED)) STORED,
    points             SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    yellow_cards       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    red_cards          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    h2h_points         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    h2h_away_goals     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    rank_position      TINYINT UNSIGNED NOT NULL DEFAULT 0,
    updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (season_id, team_id),
    CONSTRAINT fk_standings_season_team
        FOREIGN KEY (season_id, team_id) REFERENCES season_teams (season_id, team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_standings_order (season_id, rank_position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Bảng xếp hạng tự động cập nhật theo mùa giải';

CREATE TABLE player_disciplinary_summary (
    season_id              INT UNSIGNED NOT NULL,
    player_id              INT UNSIGNED NOT NULL,
    team_id                INT UNSIGNED NOT NULL,
    goals                  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    penalty_goals          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    own_goals              SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    yellow_cards_accum     SMALLINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Thẻ vàng đơn tích lũy (2 vàng 1 trận tính thành đỏ gián tiếp)',
    total_yellow_cards     SMALLINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Tổng số thẻ vàng đã nhận',
    red_cards              SMALLINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Tổng số thẻ đỏ (trực tiếp + gián tiếp)',
    remaining_ban_matches  TINYINT UNSIGNED NOT NULL DEFAULT 0,
    ban_reason             VARCHAR(255) NULL,
    updated_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (season_id, player_id),
    CONSTRAINT fk_pds_season
        FOREIGN KEY (season_id) REFERENCES seasons (season_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_pds_player
        FOREIGN KEY (player_id) REFERENCES players (player_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_pds_team
        FOREIGN KEY (team_id) REFERENCES teams (team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_pds_ban (season_id, remaining_ban_matches),
    INDEX idx_pds_goals (season_id, goals)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Tổng hợp bàn thắng, thẻ phạt và số trận còn bị treo giò theo mùa';

CREATE TABLE player_suspensions (
    suspension_id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    season_id          INT UNSIGNED NOT NULL,
    player_id          INT UNSIGNED NOT NULL,
    team_id            INT UNSIGNED NOT NULL,
    source_match_id    BIGINT UNSIGNED NULL,
    reason             ENUM('second_yellow', 'direct_red', 'accum_5_yellow', 'accum_10_yellow', 'accum_15_yellow', 'manual') NOT NULL,
    ban_matches        TINYINT UNSIGNED NOT NULL,
    served_matches     TINYINT UNSIGNED NOT NULL DEFAULT 0,
    is_active          TINYINT(1) GENERATED ALWAYS AS (IF(served_matches < ban_matches, 1, 0)) STORED,
    notes              VARCHAR(255) NULL,
    issued_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_susp_ban CHECK (ban_matches >= 1),
    CONSTRAINT chk_susp_served CHECK (served_matches <= ban_matches),
    CONSTRAINT fk_susp_season
        FOREIGN KEY (season_id) REFERENCES seasons (season_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_susp_player
        FOREIGN KEY (player_id) REFERENCES players (player_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_susp_team
        FOREIGN KEY (team_id) REFERENCES teams (team_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_susp_match
        FOREIGN KEY (source_match_id) REFERENCES matches (match_id)
        ON DELETE SET NULL ON UPDATE RESTRICT,
    INDEX idx_susp_active (season_id, player_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Lịch sử án treo giò tự động và tiến độ thi hành';

-- ============================================================================
-- 5. NHÓM BẢNG BÁN VÉ, GIỮ GHẾ & SOÁT VÉ (CHỐNG BÁN TRÙNG TUYỆT ĐỐI)
-- ============================================================================

CREATE TABLE match_price_tiers (
    match_id         BIGINT UNSIGNED NOT NULL,
    stand_id         INT UNSIGNED NOT NULL,
    price            DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (match_id, stand_id),
    CONSTRAINT chk_price_tiers_pos CHECK (price > 0),
    CONSTRAINT fk_mpt_match
        FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_mpt_stand
        FOREIGN KEY (stand_id) REFERENCES stands (stand_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Bảng giá vé ghi đè theo từng trận và khán đài (nếu khác giá chuẩn)';

CREATE TABLE customers (
    customer_id      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name        VARCHAR(120) NOT NULL,
    email            VARCHAR(120) NULL,
    phone            VARCHAR(20) NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_customers_email UNIQUE (email),
    INDEX idx_customers_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Thông tin khách hàng mua vé';

CREATE TABLE ticket_orders (
    order_id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_code       VARCHAR(32) NOT NULL,
    match_id         BIGINT UNSIGNED NOT NULL,
    customer_id      BIGINT UNSIGNED NULL,
    buyer_name       VARCHAR(120) NOT NULL,
    buyer_phone      VARCHAR(20) NULL,
    sales_channel    ENUM('online', 'box_office') NOT NULL,
    payment_status   ENUM('pending', 'paid', 'cancelled', 'expired', 'refunded') NOT NULL DEFAULT 'pending',
    total_amount     DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    sold_by_staff    VARCHAR(80) NULL,
    hold_expires_at  DATETIME NULL,
    paid_at          DATETIME NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_orders_code UNIQUE (order_code),
    CONSTRAINT chk_orders_total CHECK (total_amount >= 0),
    CONSTRAINT fk_orders_match
        FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_orders_customer
        FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
        ON DELETE SET NULL ON UPDATE RESTRICT,
    INDEX idx_orders_match_status (match_id, payment_status),
    INDEX idx_orders_hold (payment_status, hold_expires_at),
    INDEX idx_orders_channel (sales_channel, payment_status, paid_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Đơn đặt/bán vé trực tuyến hoặc tại quầy';

CREATE TABLE tickets (
    ticket_id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ticket_code      VARCHAR(40) NOT NULL,
    order_id         BIGINT UNSIGNED NOT NULL,
    match_id         BIGINT UNSIGNED NOT NULL,
    seat_id          BIGINT UNSIGNED NOT NULL,
    price            DECIMAL(12, 2) NOT NULL,
    ticket_status    ENUM('held', 'valid', 'used', 'cancelled', 'expired', 'refunded') NOT NULL DEFAULT 'held',
    hold_expires_at  DATETIME NULL,
    -- Khóa ghế đang hiệu lực: trả về NULL khi vé bị hủy/hết hạn/hoàn tiền
    -- cho phép bán lại ghế đó mà vẫn lưu lịch sử vé cũ
    active_seat_lock BIGINT UNSIGNED GENERATED ALWAYS AS (
        CASE
            WHEN ticket_status IN ('held', 'valid', 'used') THEN seat_id
            ELSE NULL
        END
    ) STORED,
    checked_in_at    DATETIME NULL,
    checked_in_gate  VARCHAR(30) NULL,
    checked_in_by    VARCHAR(80) NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_tickets_code UNIQUE (ticket_code),
    CONSTRAINT uq_tickets_match_active_seat UNIQUE (match_id, active_seat_lock),
    CONSTRAINT chk_tickets_price CHECK (price > 0),
    CONSTRAINT fk_tickets_order
        FOREIGN KEY (order_id) REFERENCES ticket_orders (order_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_tickets_match
        FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_tickets_seat
        FOREIGN KEY (seat_id) REFERENCES seats (seat_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_tickets_match_status (match_id, ticket_status),
    INDEX idx_tickets_hold_exp (ticket_status, hold_expires_at),
    INDEX idx_tickets_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Chi tiết vé theo từng ghế - đảm bảo không bán trùng bằng UNIQUE(match_id, active_seat_lock)';

CREATE TABLE ticket_checkin_logs (
    log_id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ticket_code      VARCHAR(40) NOT NULL,
    ticket_id        BIGINT UNSIGNED NULL,
    match_id         BIGINT UNSIGNED NOT NULL,
    gate_name        VARCHAR(30) NULL,
    staff_name       VARCHAR(80) NULL,
    result           ENUM('accepted', 'not_found', 'wrong_match', 'unpaid', 'already_used', 'invalid_status') NOT NULL,
    message          VARCHAR(255) NOT NULL,
    checked_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_checkin_ticket
        FOREIGN KEY (ticket_id) REFERENCES tickets (ticket_id)
        ON DELETE SET NULL ON UPDATE RESTRICT,
    CONSTRAINT fk_checkin_match
        FOREIGN KEY (match_id) REFERENCES matches (match_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    INDEX idx_checkin_match_time (match_id, checked_at),
    INDEX idx_checkin_code (ticket_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Nhật ký soát vé tại cổng';

-- ============================================================================
-- 6. NHẬT KÝ QUẢN TRỊ (AUDIT LOG)
-- ============================================================================

CREATE TABLE audit_logs (
    audit_id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    table_name       VARCHAR(64) NOT NULL,
    action_type      ENUM('INSERT', 'UPDATE', 'DELETE', 'CHECKIN', 'SYSTEM') NOT NULL,
    record_key       VARCHAR(100) NULL,
    actor            VARCHAR(100) NOT NULL DEFAULT 'system',
    old_data         JSON NULL,
    new_data         JSON NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_table_time (table_name, created_at),
    INDEX idx_audit_actor (actor)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Nhật ký thay đổi dữ liệu và thao tác quản trị';
