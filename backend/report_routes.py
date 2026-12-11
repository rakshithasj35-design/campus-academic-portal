"""Attendance, Internal Marks, and Academic Performance report endpoints."""

from flask import Blueprint, g, jsonify, request

import database as db
from marks_calculator import enrich_marks_row, get_ia_scheme_config
from middleware import login_required
from validators import parse_int

report_bp = Blueprint("reports", __name__, url_prefix="/api/reports")


@report_bp.route("/attendance", methods=["GET"])
@login_required
def attendance_report():
    user = g.current_user
    course_id = request.args.get("course_id")
    section_id = request.args.get("section_id")
    shortage_only = request.args.get("shortage_only", "false").lower() == "true"
    use_cursor = request.args.get("use_cursor", "false").lower() == "true"

    if use_cursor and user["Role"] == "Admin":
        results = db.call_procedure("sp_cursor_process_attendance_summary", (75.0,))
        rows = results[0] if results else []
        for r in rows:
            if r.get("Attendance_Pct") is not None:
                r["Attendance_Percentage"] = float(r["Attendance_Pct"])
            r["Classes_Absent"] = int(r["Total_Classes"]) - int(r["Attended_Classes"])
            r["Total_Classes_Conducted"] = int(r["Total_Classes"])
            r["Classes_Attended"] = int(r["Attended_Classes"])
        if shortage_only:
            rows = [r for r in rows if (r.get("Attendance_Percentage") or 0) < 75.0]
        return jsonify({"report": rows, "source": "cursor_stored_procedure"}), 200

    sql = """
        SELECT s.Student_ID, s.USN,
               CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
               sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department,
               c.Course_ID, c.Course_Code, c.Course_Name, f.Faculty_Name,
               COUNT(a.Attendance_Date) AS Total_Classes_Conducted,
               COALESCE(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END), 0) AS Classes_Attended,
               COALESCE(SUM(CASE WHEN a.Status = 'Absent'  THEN 1 ELSE 0 END), 0) AS Classes_Absent,
               CASE
                   WHEN COUNT(a.Attendance_Date) = 0 THEN NULL
                   ELSE ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.Attendance_Date), 2)
               END AS Attendance_Percentage
        FROM ATTENDANCE a
        JOIN STUDENT s   ON a.Student_ID = s.Student_ID
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN COURSE c    ON a.Course_ID  = c.Course_ID
        JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
        WHERE 1=1
    """
    params = []

    if user["Role"] == "Student":
        sql += " AND s.Student_ID = %s"
        params.append(user["Related_ID"])
    elif user["Role"] == "Faculty":
        sql += " AND c.Faculty_ID = %s"
        params.append(user["Related_ID"])

    if course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        if user["Role"] == "Faculty":
            owns = db.fetch_one(
                "SELECT 1 AS ok FROM COURSE WHERE Course_ID = %s AND Faculty_ID = %s",
                (cid, user["Related_ID"]),
            )
            if not owns:
                return jsonify({"error": "Access forbidden to this course."}), 403
        sql += " AND c.Course_ID = %s"
        params.append(cid)

    if section_id:
        sid, sid_err = parse_int(section_id, "section_id", 1)
        if sid_err:
            return jsonify({"error": sid_err}), 400
        sql += " AND sec.Section_ID = %s"
        params.append(sid)

    sql += """
        GROUP BY s.Student_ID, s.USN, s.First_Name, s.Middle_Name, s.Last_Name,
                 sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department,
                 c.Course_ID, c.Course_Code, c.Course_Name, f.Faculty_Name
    """
    if shortage_only:
        sql += " HAVING Attendance_Percentage < 75.00"
    sql += " ORDER BY c.Course_Code, s.USN"

    rows = db.fetch_all(sql, tuple(params))
    for r in rows:
        pct = float(r["Attendance_Percentage"]) if r["Attendance_Percentage"] is not None else None
        r["Attendance_Percentage"] = pct
        r["Eligibility_Status"] = (
            "No Records" if pct is None else ("Eligible" if pct >= 75.0 else "Shortage (<75%)")
        )
    return jsonify({"report": rows, "source": "sql_aggregate"}), 200


@report_bp.route("/marks", methods=["GET"])
@login_required
def marks_report():
    user = g.current_user
    course_id = request.args.get("course_id")
    section_id = request.args.get("section_id")

    sql = """
        SELECT m.Marks_ID, s.Student_ID, s.USN,
               CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
               sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department,
               c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name,
               m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks
        FROM MARKS m
        JOIN STUDENT s   ON m.Student_ID = s.Student_ID
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN COURSE c    ON m.Course_ID  = c.Course_ID
        JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
        WHERE 1=1
    """
    params = []

    if user["Role"] == "Student":
        sql += " AND s.Student_ID = %s"
        params.append(user["Related_ID"])
    elif user["Role"] == "Faculty":
        sql += " AND c.Faculty_ID = %s"
        params.append(user["Related_ID"])

    if course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        if user["Role"] == "Faculty":
            owns = db.fetch_one(
                "SELECT 1 AS ok FROM COURSE WHERE Course_ID = %s AND Faculty_ID = %s",
                (cid, user["Related_ID"]),
            )
            if not owns:
                return jsonify({"error": "Access forbidden to this course."}), 403
        sql += " AND c.Course_ID = %s"
        params.append(cid)

    if section_id:
        sid, sid_err = parse_int(section_id, "section_id", 1)
        if sid_err:
            return jsonify({"error": sid_err}), 400
        sql += " AND sec.Section_ID = %s"
        params.append(sid)

    sql += " ORDER BY c.Course_Code, s.USN"
    rows = db.fetch_all(sql, tuple(params))
    scheme = get_ia_scheme_config()
    enriched = [enrich_marks_row(r, scheme) for r in rows]
    return jsonify({"report": enriched, "scheme": scheme}), 200


@report_bp.route("/academic-performance", methods=["GET"])
@login_required
def academic_performance_report():
    """Combined Attendance + Internal Marks report scoped by role."""
    user = g.current_user
    course_id = request.args.get("course_id")

    sql = """
        SELECT s.Student_ID, s.USN,
               CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
               sec.Section_Name, sec.Semester, sec.Department,
               c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name,
               COALESCE(att.Total_Classes, 0) AS Total_Classes_Conducted,
               COALESCE(att.Attended, 0)      AS Classes_Attended,
               att.Attendance_Percentage,
               m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks
        FROM STUDENT s
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN COURSE c
        JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
        LEFT JOIN (
            SELECT Student_ID, Course_ID,
                   COUNT(*) AS Total_Classes,
                   SUM(CASE WHEN Status = 'Present' THEN 1 ELSE 0 END) AS Attended,
                   ROUND(SUM(CASE WHEN Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS Attendance_Percentage
            FROM ATTENDANCE
            GROUP BY Student_ID, Course_ID
        ) att ON att.Student_ID = s.Student_ID AND att.Course_ID = c.Course_ID
        LEFT JOIN MARKS m ON m.Student_ID = s.Student_ID AND m.Course_ID = c.Course_ID
        WHERE (att.Student_ID IS NOT NULL OR m.Student_ID IS NOT NULL)
    """
    params = []

    if user["Role"] == "Student":
        sql += " AND s.Student_ID = %s"
        params.append(user["Related_ID"])
    elif user["Role"] == "Faculty":
        sql += " AND c.Faculty_ID = %s"
        params.append(user["Related_ID"])

    if course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        sql += " AND c.Course_ID = %s"
        params.append(cid)

    sql += " ORDER BY c.Course_Code, s.USN"
    rows = db.fetch_all(sql, tuple(params))
    scheme = get_ia_scheme_config()

    formatted = []
    for r in rows:
        pct = float(r["Attendance_Percentage"]) if r["Attendance_Percentage"] is not None else None
        r["Attendance_Percentage"] = pct
        r["Attendance_Status"] = (
            "No Records" if pct is None else ("Eligible" if pct >= 75.0 else "Shortage (<75%)")
        )
        if r["IA1_Marks"] is not None:
            r = enrich_marks_row(r, scheme)
        else:
            r["Total_IA_Marks"] = None
            r["Scheme_Confirmed"] = bool(scheme["Scheme_Confirmed"])
            r["Total_Status"] = "Marks Not Entered"
        formatted.append(r)

    return jsonify({"performance": formatted, "scheme": scheme}), 200
