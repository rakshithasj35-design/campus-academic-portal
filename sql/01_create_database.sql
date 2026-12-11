-- ============================================================================
-- 01_create_database.sql
-- Purpose: Create and select the MySQL database `student_attendance_management`
-- ============================================================================

CREATE DATABASE IF NOT EXISTS student_attendance_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE student_attendance_management;

-- Confirm active database and MySQL version
SELECT DATABASE() AS active_database, VERSION() AS mysql_version;
