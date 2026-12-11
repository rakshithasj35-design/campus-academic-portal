-- ============================================================================
-- 08_aggregate_queries.sql
-- Purpose: Demonstrate COUNT, SUM, AVG, MAX, MIN with GROUP BY, HAVING,
--          and ORDER BY for attendance and internal marks analytics.
-- ============================================================================

USE student_attendance_management;

-- 1. Attendance Summary per Student and Course (COUNT, SUM, calculated %)
SELECT
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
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
JOIN STUDENT s ON a.Student_ID = s.Student_ID
JOIN COURSE c  ON a.Course_ID  = c.Course_ID
GROUP BY s.Student_ID, s.USN, s.First_Name, s.Last_Name, c.Course_ID, c.Course_Code, c.Course_Name
ORDER BY Attendance_Percentage ASC, s.USN;

-- 2. Course-wise Internal Marks Statistics (COUNT, AVG, MAX, MIN)
SELECT
    c.Course_Code,
    c.Course_Name,
    COUNT(m.Marks_ID)                AS Students_Evaluated,
    ROUND(AVG(m.IA1_Marks), 2)       AS Avg_IA1,
    ROUND(AVG(m.IA2_Marks), 2)       AS Avg_IA2,
    ROUND(AVG(m.IA3_Marks), 2)       AS Avg_IA3,
    ROUND(AVG(m.Assignment_Marks),2) AS Avg_Assignment,
    MAX(m.IA1_Marks)                 AS Max_IA1,
    MIN(m.IA1_Marks)                 AS Min_IA1
FROM COURSE c
JOIN MARKS m ON c.Course_ID = m.Course_ID
GROUP BY c.Course_ID, c.Course_Code, c.Course_Name
ORDER BY Avg_IA1 DESC;

-- 3. Group Students by Section (COUNT)
SELECT
    sec.Section_ID,
    sec.Department,
    sec.Semester,
    sec.Section_Name,
    COUNT(s.Student_ID) AS Total_Students
FROM SECTION sec
LEFT JOIN STUDENT s ON sec.Section_ID = s.Section_ID
GROUP BY sec.Section_ID, sec.Department, sec.Semester, sec.Section_Name
ORDER BY sec.Department, sec.Semester, sec.Section_Name;

-- 4. Filter grouped results with HAVING: Attendance shortage list (< 75%)
SELECT
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
    c.Course_Code,
    COUNT(*) AS Classes_Conducted,
    SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Classes_Attended,
    ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS Attendance_Percentage
FROM ATTENDANCE a
JOIN STUDENT s ON a.Student_ID = s.Student_ID
JOIN COURSE c  ON a.Course_ID  = c.Course_ID
GROUP BY s.Student_ID, s.USN, s.First_Name, s.Last_Name, c.Course_ID, c.Course_Code
HAVING Attendance_Percentage < 75.00
ORDER BY Attendance_Percentage ASC;
