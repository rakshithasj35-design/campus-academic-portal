-- ============================================================================
-- 11_stored_procedures.sql
-- Purpose: Stored procedures for attendance percentage calculation, configurable
--          internal marks computation, student academic profile retrieval,
--          attendance summaries, and internal marks summaries.
-- ============================================================================

USE student_attendance_management;

DROP PROCEDURE IF EXISTS sp_calc_attendance_percentage;
DROP PROCEDURE IF EXISTS sp_calc_total_internal_marks;
DROP PROCEDURE IF EXISTS sp_get_student_academic_info;
DROP PROCEDURE IF EXISTS sp_generate_attendance_summary;
DROP PROCEDURE IF EXISTS sp_generate_marks_summary;

DELIMITER $$

-- 1. Calculate attendance percentage for a student and course
CREATE PROCEDURE sp_calc_attendance_percentage(
    IN p_student_id INT,
    IN p_course_id  INT
)
BEGIN
    SELECT
        s.Student_ID,
        s.USN,
        CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
        c.Course_ID,
        c.Course_Code,
        c.Course_Name,
        COUNT(a.Attendance_Date) AS Total_Classes,
        COALESCE(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END), 0) AS Classes_Attended,
        COALESCE(SUM(CASE WHEN a.Status = 'Absent'  THEN 1 ELSE 0 END), 0) AS Classes_Absent,
        CASE
            WHEN COUNT(a.Attendance_Date) = 0 THEN NULL
            ELSE ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.Attendance_Date), 2)
        END AS Attendance_Percentage
    FROM STUDENT s
    CROSS JOIN COURSE c
    LEFT JOIN ATTENDANCE a
           ON a.Student_ID = s.Student_ID
          AND a.Course_ID  = c.Course_ID
    WHERE s.Student_ID = p_student_id
      AND c.Course_ID  = p_course_id
    GROUP BY s.Student_ID, s.USN, s.First_Name, s.Middle_Name, s.Last_Name,
             c.Course_ID, c.Course_Code, c.Course_Name;
END$$

-- 2. Calculate total internal marks for a student and course using IA_SCHEME_CONFIG
--    Note: Individual IA1, IA2, IA3, Assignment marks remain separate.
--          Total_IA_Marks stays NULL until Scheme_Confirmed = TRUE.
CREATE PROCEDURE sp_calc_total_internal_marks(
    IN p_student_id INT,
    IN p_course_id  INT
)
BEGIN
    DECLARE v_formula VARCHAR(40);
    DECLARE v_confirmed BOOLEAN;
    DECLARE v_ia1_max INT;
    DECLARE v_ia2_max INT;
    DECLARE v_ia3_max INT;
    DECLARE v_asg_max INT;
    DECLARE v_scaled_ia_max INT;

    SELECT Formula_Type, Scheme_Confirmed, IA1_Max, IA2_Max, IA3_Max, Assignment_Max, Scaled_IA_Max
      INTO v_formula, v_confirmed, v_ia1_max, v_ia2_max, v_ia3_max, v_asg_max, v_scaled_ia_max
      FROM IA_SCHEME_CONFIG
     WHERE Config_ID = 1;

    SELECT
        m.Marks_ID,
        s.Student_ID,
        s.USN,
        CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
        c.Course_ID,
        c.Course_Code,
        c.Course_Name,
        m.IA1_Marks,
        v_ia1_max AS IA1_Max,
        m.IA2_Marks,
        v_ia2_max AS IA2_Max,
        m.IA3_Marks,
        v_ia3_max AS IA3_Max,
        m.Assignment_Marks,
        v_asg_max AS Assignment_Max,
        v_formula AS Formula_Type,
        v_confirmed AS Scheme_Confirmed,
        CASE
            WHEN v_confirmed = FALSE OR v_formula = 'PENDING_CONFIRMATION' THEN NULL
            WHEN v_formula = 'BEST_TWO_AVG_PLUS_ASSIGNMENT' THEN
                ROUND(
                    (((m.IA1_Marks + m.IA2_Marks + m.IA3_Marks - LEAST(m.IA1_Marks, m.IA2_Marks, m.IA3_Marks)) / 2.0)
                     * v_scaled_ia_max / ((v_ia1_max + v_ia2_max) / 2.0))
                    + m.Assignment_Marks,
                    2
                )
            WHEN v_formula = 'ALL_THREE_AVG_PLUS_ASSIGNMENT' THEN
                ROUND(
                    (((m.IA1_Marks + m.IA2_Marks + m.IA3_Marks) / 3.0)
                     * v_scaled_ia_max / ((v_ia1_max + v_ia2_max + v_ia3_max) / 3.0))
                    + m.Assignment_Marks,
                    2
                )
            WHEN v_formula = 'SUM_ALL' THEN
                (m.IA1_Marks + m.IA2_Marks + m.IA3_Marks + m.Assignment_Marks)
            ELSE NULL
        END AS Total_IA_Marks
    FROM MARKS m
    JOIN STUDENT s ON m.Student_ID = s.Student_ID
    JOIN COURSE c  ON m.Course_ID  = c.Course_ID
    WHERE m.Student_ID = p_student_id
      AND m.Course_ID  = p_course_id;
END$$

-- 3. Retrieve complete student academic information (personal + section + course attendance & marks)
CREATE PROCEDURE sp_get_student_academic_info(
    IN p_student_id INT
)
BEGIN
    SELECT
        s.Student_ID,
        s.USN,
        s.First_Name,
        s.Middle_Name,
        s.Last_Name,
        CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
        s.Email,
        s.Phone,
        sec.Section_ID,
        sec.Section_Name,
        sec.Semester,
        sec.Department
    FROM STUDENT s
    JOIN SECTION sec ON s.Section_ID = sec.Section_ID
    WHERE s.Student_ID = p_student_id;

    SELECT
        c.Course_ID,
        c.Course_Code,
        c.Course_Name,
        c.Credits,
        f.Faculty_Name,
        COUNT(a.Attendance_Date) AS Total_Classes,
        COALESCE(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END), 0) AS Classes_Attended,
        CASE
            WHEN COUNT(a.Attendance_Date) = 0 THEN NULL
            ELSE ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.Attendance_Date), 2)
        END AS Attendance_Percentage,
        m.IA1_Marks,
        m.IA2_Marks,
        m.IA3_Marks,
        m.Assignment_Marks
    FROM COURSE c
    JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
    LEFT JOIN ATTENDANCE a ON a.Course_ID = c.Course_ID AND a.Student_ID = p_student_id
    LEFT JOIN MARKS m      ON m.Course_ID = c.Course_ID AND m.Student_ID = p_student_id
    WHERE a.Student_ID IS NOT NULL OR m.Student_ID IS NOT NULL
    GROUP BY c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name,
             m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks
    ORDER BY c.Course_Code;
END$$

-- 4. Generate attendance summary (pass NULL for all courses, or Course_ID to filter)
CREATE PROCEDURE sp_generate_attendance_summary(
    IN p_course_id INT
)
BEGIN
    SELECT
        s.Student_ID,
        s.USN,
        CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
        sec.Section_Name,
        sec.Semester,
        c.Course_ID,
        c.Course_Code,
        c.Course_Name,
        COUNT(a.Attendance_Date) AS Total_Classes_Conducted,
        SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Classes_Attended,
        SUM(CASE WHEN a.Status = 'Absent'  THEN 1 ELSE 0 END) AS Classes_Absent,
        ROUND(
            SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.Attendance_Date),
            2
        ) AS Attendance_Percentage
    FROM ATTENDANCE a
    JOIN STUDENT s   ON a.Student_ID = s.Student_ID
    JOIN SECTION sec ON s.Section_ID = sec.Section_ID
    JOIN COURSE c    ON a.Course_ID  = c.Course_ID
    WHERE (p_course_id IS NULL OR c.Course_ID = p_course_id)
    GROUP BY s.Student_ID, s.USN, s.First_Name, s.Middle_Name, s.Last_Name,
             sec.Section_Name, sec.Semester, c.Course_ID, c.Course_Code, c.Course_Name
    ORDER BY c.Course_Code, s.USN;
END$$

-- 5. Generate internal marks summary (pass NULL for all courses, or Course_ID to filter)
CREATE PROCEDURE sp_generate_marks_summary(
    IN p_course_id INT
)
BEGIN
    DECLARE v_formula VARCHAR(40);
    DECLARE v_confirmed BOOLEAN;
    DECLARE v_ia1_max INT;
    DECLARE v_ia2_max INT;
    DECLARE v_ia3_max INT;
    DECLARE v_scaled_ia_max INT;

    SELECT Formula_Type, Scheme_Confirmed, IA1_Max, IA2_Max, IA3_Max, Scaled_IA_Max
      INTO v_formula, v_confirmed, v_ia1_max, v_ia2_max, v_ia3_max, v_scaled_ia_max
      FROM IA_SCHEME_CONFIG
     WHERE Config_ID = 1;

    SELECT
        m.Marks_ID,
        s.Student_ID,
        s.USN,
        CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
        sec.Section_Name,
        sec.Semester,
        c.Course_ID,
        c.Course_Code,
        c.Course_Name,
        m.IA1_Marks,
        m.IA2_Marks,
        m.IA3_Marks,
        m.Assignment_Marks,
        v_confirmed AS Scheme_Confirmed,
        CASE
            WHEN v_confirmed = FALSE OR v_formula = 'PENDING_CONFIRMATION' THEN NULL
            WHEN v_formula = 'BEST_TWO_AVG_PLUS_ASSIGNMENT' THEN
                ROUND(
                    (((m.IA1_Marks + m.IA2_Marks + m.IA3_Marks - LEAST(m.IA1_Marks, m.IA2_Marks, m.IA3_Marks)) / 2.0)
                     * v_scaled_ia_max / ((v_ia1_max + v_ia2_max) / 2.0))
                    + m.Assignment_Marks,
                    2
                )
            WHEN v_formula = 'ALL_THREE_AVG_PLUS_ASSIGNMENT' THEN
                ROUND(
                    (((m.IA1_Marks + m.IA2_Marks + m.IA3_Marks) / 3.0)
                     * v_scaled_ia_max / ((v_ia1_max + v_ia2_max + v_ia3_max) / 3.0))
                    + m.Assignment_Marks,
                    2
                )
            WHEN v_formula = 'SUM_ALL' THEN
                (m.IA1_Marks + m.IA2_Marks + m.IA3_Marks + m.Assignment_Marks)
            ELSE NULL
        END AS Total_IA_Marks
    FROM MARKS m
    JOIN STUDENT s   ON m.Student_ID = s.Student_ID
    JOIN SECTION sec ON s.Section_ID = sec.Section_ID
    JOIN COURSE c    ON m.Course_ID  = c.Course_ID
    WHERE (p_course_id IS NULL OR c.Course_ID = p_course_id)
    ORDER BY c.Course_Code, s.USN;
END$$

DELIMITER ;

-- Test calls (uncomment or run directly after seeding):
-- CALL sp_calc_attendance_percentage(1, 1);
-- CALL sp_calc_total_internal_marks(1, 1);
-- CALL sp_get_student_academic_info(1);
-- CALL sp_generate_attendance_summary(NULL);
-- CALL sp_generate_marks_summary(1);
