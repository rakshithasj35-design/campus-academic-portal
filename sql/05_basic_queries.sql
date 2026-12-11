-- ============================================================================
-- 05_basic_queries.sql
-- Purpose: Demonstrate CREATE, INSERT, SELECT, UPDATE, DELETE, ALTER, and DROP.
--          Note: ALTER and DROP are demonstrated ONLY on a disposable
--          demonstration table (`TEMP_DEMO_NOTICE`), never on core tables.
-- ============================================================================

USE student_attendance_management;

-- 1. CREATE (Disposable demonstration table)
CREATE TABLE IF NOT EXISTS TEMP_DEMO_NOTICE (
    Notice_ID INT AUTO_INCREMENT PRIMARY KEY,
    Title     VARCHAR(100) NOT NULL,
    Posted_On DATE NOT NULL DEFAULT (CURRENT_DATE)
) ENGINE=InnoDB;

-- 2. ALTER (Add and modify a column on the disposable demonstration table)
ALTER TABLE TEMP_DEMO_NOTICE
    ADD COLUMN Audience VARCHAR(30) NOT NULL DEFAULT 'All Students';

DESCRIBE TEMP_DEMO_NOTICE;

-- 3. INSERT (Insert a sample student row and a demo notice row)
INSERT INTO TEMP_DEMO_NOTICE (Title, Audience)
VALUES ('IA-1 Timetable Published', 'Sem 5 CSE');

INSERT INTO STUDENT (First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID)
VALUES ('Demo', 'Kumar', 'Student', '1MS23CS998', 'demo.student@student.edu', '9800000001', 1);

-- 4. SELECT (Read inserted data and core student list)
SELECT * FROM TEMP_DEMO_NOTICE;

SELECT Student_ID,
       CONCAT_WS(' ', First_Name, Middle_Name, Last_Name) AS Full_Name,
       USN, Email, Phone, Section_ID
FROM STUDENT
ORDER BY Student_ID;

-- 5. UPDATE (Update the demonstration student's phone number)
UPDATE STUDENT
SET Phone = '9800000099'
WHERE USN = '1MS23CS998';

SELECT Student_ID, USN, Phone
FROM STUDENT
WHERE USN = '1MS23CS998';

-- 6. DELETE (Remove the temporary demonstration student row)
DELETE FROM STUDENT
WHERE USN = '1MS23CS998';

-- 7. DROP (Drop ONLY the disposable demonstration table)
DROP TABLE IF EXISTS TEMP_DEMO_NOTICE;
