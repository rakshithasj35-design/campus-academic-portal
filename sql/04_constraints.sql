-- ============================================================================
-- 04_constraints.sql
-- Purpose: Inspect and verify all integrity constraints (PRIMARY KEY,
--          FOREIGN KEY, UNIQUE, NOT NULL, CHECK, DEFAULT) on the project
--          database, and demonstrate constraint enforcement safely.
-- ============================================================================

USE student_attendance_management;

-- 1. List all PRIMARY KEY, FOREIGN KEY, UNIQUE, and CHECK constraints
SELECT
    tc.TABLE_NAME,
    tc.CONSTRAINT_NAME,
    tc.CONSTRAINT_TYPE
FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
WHERE tc.TABLE_SCHEMA = 'student_attendance_management'
ORDER BY tc.TABLE_NAME, tc.CONSTRAINT_TYPE, tc.CONSTRAINT_NAME;

-- 2. Inspect FOREIGN KEY references and ON UPDATE / ON DELETE actions
SELECT
    rc.TABLE_NAME,
    rc.CONSTRAINT_NAME,
    kcu.COLUMN_NAME,
    rc.REFERENCED_TABLE_NAME,
    kcu.REFERENCED_COLUMN_NAME,
    rc.UPDATE_RULE,
    rc.DELETE_RULE
FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc
JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
  ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
 AND rc.CONSTRAINT_NAME   = kcu.CONSTRAINT_NAME
WHERE rc.CONSTRAINT_SCHEMA = 'student_attendance_management'
ORDER BY rc.TABLE_NAME, rc.CONSTRAINT_NAME;

-- 3. Inspect NOT NULL and DEFAULT definitions for all columns
SELECT
    TABLE_NAME,
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT,
    COLUMN_KEY
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'student_attendance_management'
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- 4. Inspect CHECK constraint expressions (MySQL 8.0+)
SELECT
    cc.CONSTRAINT_NAME,
    tc.TABLE_NAME,
    cc.CHECK_CLAUSE
FROM INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
JOIN INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
  ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
 AND cc.CONSTRAINT_NAME   = tc.CONSTRAINT_NAME
WHERE cc.CONSTRAINT_SCHEMA = 'student_attendance_management'
ORDER BY tc.TABLE_NAME, cc.CONSTRAINT_NAME;

-- 5. Constraint test examples (commented out so script executes cleanly;
--    uncomment individual statements to observe MySQL rejecting invalid rows):
--    a) UNIQUE violation (Duplicate USN):
--       INSERT INTO STUDENT (First_Name, Last_Name, USN, Email, Phone, Section_ID)
--       VALUES ('Test', 'User', '1MS23CS001', 'dup.usn@student.edu', '9999999999', 1);
--    b) NOT NULL violation (Missing Section_ID - enforces total participation):
--       INSERT INTO STUDENT (First_Name, Last_Name, USN, Email, Phone, Section_ID)
--       VALUES ('Test', 'User', '1MS23CS999', 'null.sec@student.edu', '9999999999', NULL);
--    c) CHECK violation (Invalid Semester = 12):
--       INSERT INTO SECTION (Section_Name, Semester, Department)
--       VALUES ('Z', 12, 'Computer Science and Engineering');
--    d) CHECK violation (Invalid Attendance Status = 'Late'):
--       INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status)
--       VALUES (1, 1, '2026-11-20', 'Late');
--    e) FOREIGN KEY violation (Non-existent Faculty_ID = 999):
--       INSERT INTO COURSE (Course_Code, Course_Name, Credits, Faculty_ID)
--       VALUES ('BCS999', 'Invalid Course', 3, 999);
