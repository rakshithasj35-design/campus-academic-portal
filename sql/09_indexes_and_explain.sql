-- ============================================================================
-- 09_indexes_and_explain.sql
-- Purpose: Create secondary indexes on frequently searched/filtered columns
--          and demonstrate execution plans using EXPLAIN.
-- ============================================================================

USE student_attendance_management;

-- Note: Primary keys and UNIQUE constraints (USN, Course_Code, Email,
--       (Student_ID, Course_ID, Attendance_Date)) already have B-Tree indexes.
--       Below are additional composite/secondary indexes for common searches.

CREATE INDEX idx_student_name
    ON STUDENT (Last_Name, First_Name);

CREATE INDEX idx_student_section
    ON STUDENT (Section_ID);

CREATE INDEX idx_attendance_course_date
    ON ATTENDANCE (Course_ID, Attendance_Date);

CREATE INDEX idx_marks_course
    ON MARKS (Course_ID);

CREATE INDEX idx_faculty_department
    ON FACULTY (Department);

CREATE INDEX idx_audit_table_date
    ON AUDIT_LOG (Table_Name, Action_Date);

CREATE INDEX idx_users_role_related
    ON USERS (Role, Related_ID);

-- Inspect all indexes created in the database
SHOW INDEX FROM STUDENT;
SHOW INDEX FROM ATTENDANCE;
SHOW INDEX FROM MARKS;

-- EXPLAIN Plan 1: Lookup student by unique USN (expects type = 'const')
EXPLAIN
SELECT Student_ID, First_Name, Last_Name, Email, Section_ID
FROM STUDENT
WHERE USN = '1MS23CS001';

-- EXPLAIN Plan 2: Filter students by Section_ID (uses idx_student_section)
EXPLAIN
SELECT Student_ID, USN, First_Name, Last_Name
FROM STUDENT
WHERE Section_ID = 1;

-- EXPLAIN Plan 3: Filter attendance by Course_ID and date range
-- (uses idx_attendance_course_date)
EXPLAIN
SELECT Student_ID, Attendance_Date, Status
FROM ATTENDANCE
WHERE Course_ID = 1
  AND Attendance_Date BETWEEN '2026-11-01' AND '2026-11-15';

-- EXPLAIN Plan 4: Search student by Last_Name prefix (uses idx_student_name)
EXPLAIN
SELECT Student_ID, USN, First_Name, Last_Name
FROM STUDENT
WHERE Last_Name LIKE 'Sha%';
