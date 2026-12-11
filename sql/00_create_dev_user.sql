-- ============================================================================
-- 00_create_dev_user.sql
-- Purpose: Create the project database and a dedicated local MySQL
--          development user with least-privilege permissions scoped to
--          `student_attendance_management`.
-- Run this file once as MySQL `root` inside MySQL Workbench.
-- IMPORTANT: Replace 'ReplaceWithYourStrongDevPassword!' before executing,
--            and put the same password into backend/.env (DB_PASSWORD).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS student_attendance_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Create a dedicated local development user for both localhost and 127.0.0.1
CREATE USER IF NOT EXISTS 'dbms_app_user'@'localhost'
    IDENTIFIED BY 'ReplaceWithYourStrongDevPassword!';
CREATE USER IF NOT EXISTS 'dbms_app_user'@'127.0.0.1'
    IDENTIFIED BY 'ReplaceWithYourStrongDevPassword!';

-- Grant privileges only on the project database (including triggers/routines)
GRANT ALL PRIVILEGES ON student_attendance_management.*
    TO 'dbms_app_user'@'localhost';
GRANT ALL PRIVILEGES ON student_attendance_management.*
    TO 'dbms_app_user'@'127.0.0.1';

-- Allow trigger/procedure/cursor creation by non-SUPER users when binary logging is enabled
SET GLOBAL log_bin_trust_function_creators = 1;

FLUSH PRIVILEGES;

-- Verify user grants
SHOW GRANTS FOR 'dbms_app_user'@'localhost';
