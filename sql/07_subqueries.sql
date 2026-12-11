-- ============================================================================
-- 07_subqueries.sql
-- Purpose: Demonstrate meaningful scalar, correlated, and nested subqueries.
-- ============================================================================

USE student_attendance_management;

-- 1. Students whose overall attendance percentage is ABOVE the overall
--    institution-wide average attendance percentage
SELECT
    s.Student_ID,
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
    COUNT(*) AS Total_Classes,
    SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Classes_Attended,
    ROUND(
        SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
        2
    ) AS Attendance_Percentage
FROM STUDENT s
JOIN ATTENDANCE a ON s.Student_ID = a.Student_ID
GROUP BY s.Student_ID, s.USN, s.First_Name, s.Last_Name
HAVING Attendance_Percentage > (
    SELECT AVG(student_pct)
    FROM (
        SELECT
            SUM(CASE WHEN Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*) AS student_pct
        FROM ATTENDANCE
        GROUP BY Student_ID
    ) AS per_student_att
)
ORDER BY Attendance_Percentage DESC;

-- 2. Correlated Subquery: Students whose IA1_Marks are strictly ABOVE the
--    average IA1_Marks for that specific course
SELECT
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
    c.Course_Code,
    c.Course_Name,
    m.IA1_Marks,
    (
        SELECT ROUND(AVG(m2.IA1_Marks), 2)
        FROM MARKS m2
        WHERE m2.Course_ID = m.Course_ID
    ) AS Course_Avg_IA1
FROM MARKS m
JOIN STUDENT s ON m.Student_ID = s.Student_ID
JOIN COURSE c  ON m.Course_ID  = c.Course_ID
WHERE m.IA1_Marks > (
    SELECT AVG(m2.IA1_Marks)
    FROM MARKS m2
    WHERE m2.Course_ID = m.Course_ID
)
ORDER BY c.Course_Code, m.IA1_Marks DESC;

-- 3. Subquery with IN: Courses where at least one student has < 75% attendance
SELECT
    c.Course_ID,
    c.Course_Code,
    c.Course_Name,
    f.Faculty_Name
FROM COURSE c
JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
WHERE c.Course_ID IN (
    SELECT a.Course_ID
    FROM ATTENDANCE a
    GROUP BY a.Student_ID, a.Course_ID
    HAVING (SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) < 75.0
)
ORDER BY c.Course_Code;

-- 4. Subquery with NOT EXISTS: Find any courses that currently have no
--    attendance entries on a specific date ('2026-11-12')
SELECT
    c.Course_ID,
    c.Course_Code,
    c.Course_Name
FROM COURSE c
WHERE NOT EXISTS (
    SELECT 1
    FROM ATTENDANCE a
    WHERE a.Course_ID = c.Course_ID
      AND a.Attendance_Date = '2026-11-12'
)
ORDER BY c.Course_Code;
