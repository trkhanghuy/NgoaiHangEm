-- ============================================================================
-- HỆ THỐNG QUẢN LÝ SỰ KIỆN BÓNG ĐÁ - NGOẠI HẠNG EM
-- Tệp 00: Cài đặt toàn bộ hệ quản trị cơ sở dữ liệu MySQL 8.0+
-- Cách chạy từ thư mục mysql/:
--   mysql -u root -p < 00_install_all.sql
-- ============================================================================

SOURCE 01_schema.sql;
SOURCE 02_triggers_and_functions.sql;
SOURCE 03_procedures.sql;
SOURCE 04_views.sql;
SOURCE 05_roles_and_security.sql;
SOURCE 06_events_maintenance.sql;
SOURCE 07_seed_data.sql;

SELECT 'Cài đặt CSDL ngoai_hang_em hoàn tất!' AS status;
