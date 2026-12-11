-- ============================================================================
-- 13_transactions.sql
-- Purpose: Demonstrate START TRANSACTION, COMMIT, and ROLLBACK to guarantee
--          atomicity across multi-table operations (preventing partial updates).
-- ============================================================================

USE student_attendance_management;

-- ============================================================================
-- CASE 1: SUCCESSFUL TRANSACTION (COMMIT)
-- Scenario: Atomically enroll a newly admitted student into STUDENT and create
--           their initial MARKS record for course BCS501. Either both succeed
--           or neither is saved.
-- ============================================================================
START TRANSACTION;

INSERT INTO STUDENT (First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID)
VALUES ('Kiran', NULL, 'Babu', '1MS23CS099', 'kiran.babu@student.edu', '9900990099', 1);

SET @new_student_id = LAST_INSERT_ID();

INSERT INTO MARKS (IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks, Student_ID, Course_ID)
VALUES (24, 25, 23, 17, @new_student_id, 1);

COMMIT;

-- Verify committed rows exist together
SELECT s.Student_ID, s.USN, s.First_Name, m.Course_ID, m.IA1_Marks
FROM STUDENT s
JOIN MARKS m ON s.Student_ID = m.Student_ID
WHERE s.USN = '1MS23CS099';

-- ============================================================================
-- CASE 2: FAILED / ROLLED-BACK TRANSACTION (ROLLBACK)
-- Scenario: Inside a stored procedure with a SQLEXCEPTION handler, insert a
--           valid ATTENDANCE row first, then attempt an invalid MARKS insert
--           (IA1_Marks = 999, which triggers SIGNAL SQLSTATE '45000'). The
--           handler invokes ROLLBACK so the first ATTENDANCE row is undone too.
-- ============================================================================
DROP PROCEDURE IF EXISTS sp_demo_transaction_rollback;

DELIMITER $$

CREATE PROCEDURE sp_demo_transaction_rollback()
BEGIN
    DECLARE v_status_msg VARCHAR(120) DEFAULT 'Committed successfully';

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET v_status_msg = 'Error encountered: Transaction ROLLED BACK cleanly (no partial updates saved).';
        SELECT v_status_msg AS Transaction_Result;
    END;

    START TRANSACTION;

    -- Step 1 (Valid): Mark attendance for USN 1MS23CS099 on 2026-11-25
    INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status)
    SELECT Student_ID, 1, '2026-11-25', 'Present'
    FROM STUDENT
    WHERE USN = '1MS23CS099';

    -- Step 2 (Invalid): Attempt to insert out-of-range marks (rejected by trigger)
    INSERT INTO MARKS (IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks, Student_ID, Course_ID)
    SELECT 999, 20, 20, 15, Student_ID, 2
    FROM STUDENT
    WHERE USN = '1MS23CS099';

    COMMIT;
    SELECT v_status_msg AS Transaction_Result;
END$$

DELIMITER ;

-- Execute the rollback demonstration
CALL sp_demo_transaction_rollback();

-- Verify that the attendance row from Step 1 was NOT saved due to ROLLBACK
SELECT *
FROM ATTENDANCE a
JOIN STUDENT s ON a.Student_ID = s.Student_ID
WHERE s.USN = '1MS23CS099'
  AND a.Attendance_Date = '2026-11-25';

-- Clean up the temporary student created in Case 1 so sample counts stay clean
DELETE FROM STUDENT WHERE USN = '1MS23CS099';
