-- ============================================================================
-- 06_join_queries.sql
-- Purpose: Demonstrate INNER JOIN, LEFT JOIN, and RIGHT JOIN queries across
--          SECTION, STUDENT, FACULTY, COURSE, ATTENDANCE, and MARKS.
-- ============================================================================

USE student_attendance_management;

-- 1. INNER JOIN: Student full details with Section, Course, Faculty, and Marks
SELECT
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
    sec.Section_Name,
    sec.Semester,
    sec.Department,
    c.Course_Code,
    c.Course_Name,
    f.Faculty_Name,
    m.IA1_Marks,
    m.IA2_Marks,
    m.IA3_Marks,
    m.Assignment_Marks
FROM STUDENT s
INNER JOIN SECTION sec ON s.Section_ID = sec.Section_ID
INNER JOIN MARKS m     ON s.Student_ID = m.Student_ID
INNER JOIN COURSE c    ON m.Course_ID  = c.Course_ID
INNER JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
ORDER BY sec.Semester, sec.Section_Name, s.USN, c.Course_Code;

-- 2. INNER JOIN: Daily attendance register with Student, Course, and Faculty
SELECT
    a.Attendance_Date,
    c.Course_Code,
    c.Course_Name,
    f.Faculty_Name,
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
    a.Status
FROM ATTENDANCE a
INNER JOIN STUDENT s ON a.Student_ID = s.Student_ID
INNER JOIN COURSE c  ON a.Course_ID  = c.Course_ID
INNER JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
ORDER BY a.Attendance_Date DESC, c.Course_Code, s.USN;

-- 3. LEFT JOIN: List ALL students and their marks (including students who
--    may not yet have marks in a given course)
SELECT
    s.Student_ID,
    s.USN,
    CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
    c.Course_Code,
    m.IA1_Marks,
    m.IA2_Marks,
    m.IA3_Marks,
    m.Assignment_Marks
FROM STUDENT s
LEFT JOIN MARKS m  ON s.Student_ID = m.Student_ID
LEFT JOIN COURSE c ON m.Course_ID  = c.Course_ID
ORDER BY s.USN, c.Course_Code;

-- 4. LEFT JOIN: List ALL faculty members and any courses they handle
SELECT
    f.Faculty_ID,
    f.Faculty_Name,
    f.Department,
    COALESCE(c.Course_Code, 'Not Assigned') AS Course_Code,
    COALESCE(c.Course_Name, 'No Course Assigned') AS Course_Name
FROM FACULTY f
LEFT JOIN COURSE c ON f.Faculty_ID = c.Faculty_ID
ORDER BY f.Faculty_ID, c.Course_Code;

-- 5. RIGHT JOIN: List ALL courses and any attendance summary recorded for them
SELECT
    c.Course_Code,
    c.Course_Name,
    COUNT(a.Attendance_Date) AS Total_Attendance_Entries,
    SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Present_Count
FROM ATTENDANCE a
RIGHT JOIN COURSE c ON a.Course_ID = c.Course_ID
GROUP BY c.Course_ID, c.Course_Code, c.Course_Name
ORDER BY c.Course_Code;
