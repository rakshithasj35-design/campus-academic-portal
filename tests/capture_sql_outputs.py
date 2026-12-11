"""Capture real SQL query, EXPLAIN, stored procedure, and cursor outputs for Chapter 5.4 & 5.6."""

import os
import sys

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
sys.path.insert(0, BACKEND_DIR)

import database as db  # noqa: E402


def main():
    print("--- 1. INNER JOIN SAMPLE (Top 5) ---")
    rows = db.fetch_all(
        """
        SELECT s.USN, CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
               sec.Section_Name, c.Course_Code, f.Faculty_Name,
               m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks
        FROM STUDENT s
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN MARKS m     ON s.Student_ID = m.Student_ID
        JOIN COURSE c    ON m.Course_ID  = c.Course_ID
        JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
        ORDER BY s.USN, c.Course_Code
        LIMIT 5
        """
    )
    for r in rows:
        print(r)

    print("\n--- 2. AGGREGATE & HAVING (<75% SHORTAGE) ---")
    shortage = db.fetch_all(
        """
        SELECT s.USN, CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
               c.Course_Code, COUNT(*) AS Conducted,
               SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) AS Attended,
               ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS Pct
        FROM ATTENDANCE a
        JOIN STUDENT s ON a.Student_ID = s.Student_ID
        JOIN COURSE c  ON a.Course_ID  = c.Course_ID
        GROUP BY s.Student_ID, s.USN, s.First_Name, s.Last_Name, c.Course_ID, c.Course_Code
        HAVING Pct < 75.00
        ORDER BY Pct ASC
        """
    )
    for r in shortage:
        print(r)

    print("\n--- 3. EXPLAIN BY USN ---")
    exp1 = db.fetch_all("EXPLAIN SELECT Student_ID, First_Name, Last_Name FROM STUDENT WHERE USN = '1MS23CS001'")
    for r in exp1:
        print({"table": r["table"], "type": r["type"], "possible_keys": r["possible_keys"], "key": r["key"], "rows": r["rows"]})

    print("\n--- 4. CURSOR PROCEDURE (75%) TOP 5 ---")
    cur_rows = db.call_procedure("sp_cursor_process_attendance_summary", (75.0,))[0]
    for r in cur_rows[:5]:
        print(r)


if __name__ == "__main__":
    main()
