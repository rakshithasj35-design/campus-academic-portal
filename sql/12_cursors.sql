-- ============================================================================
-- 12_cursors.sql
-- Purpose: Demonstrate a meaningful MySQL CURSOR inside a stored procedure
--          to iterate through student-course attendance aggregates, compute
--          attendance percentage, classify eligibility vs shortage, and
--          compute how many additional consecutive classes are needed to
--          reach the required minimum percentage threshold (e.g., 75%).
-- ============================================================================

USE student_attendance_management;

DROP PROCEDURE IF EXISTS sp_cursor_process_attendance_summary;

DELIMITER $$

CREATE PROCEDURE sp_cursor_process_attendance_summary(
    IN p_min_percentage DECIMAL(5,2)
)
BEGIN
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_student_id INT;
    DECLARE v_usn VARCHAR(15);
    DECLARE v_student_name VARCHAR(100);
    DECLARE v_course_id INT;
    DECLARE v_course_code VARCHAR(10);
    DECLARE v_course_name VARCHAR(60);
    DECLARE v_total_classes INT;
    DECLARE v_attended_classes INT;
    DECLARE v_pct DECIMAL(5,2);
    DECLARE v_status_label VARCHAR(30);
    DECLARE v_classes_needed INT;

    -- 1. Declare the cursor over aggregated student-course attendance rows
    DECLARE cur_attendance CURSOR FOR
        SELECT
            s.Student_ID,
            s.USN,
            CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
            c.Course_ID,
            c.Course_Code,
            c.Course_Name,
            COUNT(a.Attendance_Date) AS Total_Classes,
            SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Attended_Classes
        FROM ATTENDANCE a
        JOIN STUDENT s ON a.Student_ID = s.Student_ID
        JOIN COURSE c  ON a.Course_ID  = c.Course_ID
        GROUP BY s.Student_ID, s.USN, s.First_Name, s.Middle_Name, s.Last_Name,
                 c.Course_ID, c.Course_Code, c.Course_Name
        ORDER BY c.Course_Code, s.USN;

    -- 2. Declare NOT FOUND handler to terminate the loop cleanly
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    -- Temporary result table populated row-by-row inside the cursor loop
    DROP TEMPORARY TABLE IF EXISTS tmp_cursor_attendance_report;
    CREATE TEMPORARY TABLE tmp_cursor_attendance_report (
        Student_ID          INT,
        USN                 VARCHAR(15),
        Student_Name        VARCHAR(100),
        Course_ID           INT,
        Course_Code         VARCHAR(10),
        Course_Name         VARCHAR(60),
        Total_Classes       INT,
        Attended_Classes    INT,
        Attendance_Pct      DECIMAL(5,2),
        Eligibility_Status  VARCHAR(30),
        Classes_Needed_75   INT
    );

    -- 3. OPEN the cursor
    OPEN cur_attendance;

    -- 4. FETCH and process rows inside LOOP
    read_loop: LOOP
        FETCH cur_attendance INTO
            v_student_id, v_usn, v_student_name,
            v_course_id, v_course_code, v_course_name,
            v_total_classes, v_attended_classes;

        IF v_done = 1 THEN
            LEAVE read_loop;
        END IF;

        IF v_total_classes = 0 THEN
            SET v_pct = 0.00;
            SET v_status_label = 'No Classes Recorded';
            SET v_classes_needed = 0;
        ELSE
            SET v_pct = ROUND((v_attended_classes * 100.0) / v_total_classes, 2);

            IF v_pct >= p_min_percentage THEN
                SET v_status_label = 'Eligible';
                SET v_classes_needed = 0;
            ELSE
                SET v_status_label = 'Shortage';
                -- Solve: (attended + x) / (total + x) >= min_pct / 100
                -- x >= (min_pct*total - 100*attended) / (100 - min_pct)
                IF p_min_percentage < 100.00 THEN
                    SET v_classes_needed = CEIL(
                        (p_min_percentage * v_total_classes - 100.0 * v_attended_classes)
                        / (100.0 - p_min_percentage)
                    );
                    IF v_classes_needed < 0 THEN
                        SET v_classes_needed = 0;
                    END IF;
                ELSE
                    SET v_classes_needed = 0;
                END IF;
            END IF;
        END IF;

        INSERT INTO tmp_cursor_attendance_report VALUES (
            v_student_id, v_usn, v_student_name,
            v_course_id, v_course_code, v_course_name,
            v_total_classes, v_attended_classes,
            v_pct, v_status_label, v_classes_needed
        );
    END LOOP;

    -- 5. CLOSE the cursor
    CLOSE cur_attendance;

    SELECT * FROM tmp_cursor_attendance_report
    ORDER BY Attendance_Pct ASC, Course_Code, USN;

    DROP TEMPORARY TABLE IF EXISTS tmp_cursor_attendance_report;
END$$

DELIMITER ;

-- Example execution (check eligibility against 75.00% requirement):
-- CALL sp_cursor_process_attendance_summary(75.00);
