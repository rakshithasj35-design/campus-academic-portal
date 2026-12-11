"""Attendance marking, viewing, updating, deleting, and percentage routes."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError

import database as db
from middleware import role_required
from validators import clean_str, parse_date_iso, parse_int, require_non_empty

attendance_bp = Blueprint("attendance", __name__, url_prefix="/api/attendance")


def _verify_faculty_owns_course(faculty_id, course_id):
    return db.fetch_one(
        "SELECT Course_ID FROM COURSE WHERE Course_ID = %s AND Faculty_ID = %s",
        (course_id, faculty_id),
    )


@attendance_bp.route("", methods=["GET"])
@role_required("Admin", "Faculty")
def list_attendance():
    user = g.current_user
    course_id = request.args.get("course_id")
    student_id = request.args.get("student_id")
    section_id = request.args.get("section_id")
    att_date = clean_str(request.args.get("date"))
    status = clean_str(request.args.get("status"))

    sql = """
        SELECT a.Student_ID, a.Course_ID, DATE_FORMAT(a.Attendance_Date, '%Y-%m-%d') AS Attendance_Date,
               a.Status,
               s.USN, CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
               sec.Section_ID, sec.Section_Name, sec.Semester,
               c.Course_Code, c.Course_Name, f.Faculty_Name
        FROM ATTENDANCE a
        JOIN STUDENT s   ON a.Student_ID = s.Student_ID
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN COURSE c    ON a.Course_ID  = c.Course_ID
        JOIN FACULTY f   ON c.Faculty_ID = f.Faculty_ID
        WHERE 1=1
    """
    params = []

    if user["Role"] == "Faculty":
        if course_id:
            cid, cid_err = parse_int(course_id, "course_id", 1)
            if cid_err:
                return jsonify({"error": cid_err}), 400
            if not _verify_faculty_owns_course(user["Related_ID"], cid):
                return jsonify(
                    {"error": "Access forbidden: you are not assigned to this course."}
                ), 403
            sql += " AND a.Course_ID = %s"
            params.append(cid)
        else:
            sql += " AND c.Faculty_ID = %s"
            params.append(user["Related_ID"])
    elif course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        sql += " AND a.Course_ID = %s"
        params.append(cid)

    if student_id:
        sid, sid_err = parse_int(student_id, "student_id", 1)
        if sid_err:
            return jsonify({"error": sid_err}), 400
        sql += " AND a.Student_ID = %s"
        params.append(sid)

    if section_id:
        sec_id, sec_err = parse_int(section_id, "section_id", 1)
        if sec_err:
            return jsonify({"error": sec_err}), 400
        sql += " AND sec.Section_ID = %s"
        params.append(sec_id)

    if att_date:
        parsed_date, d_err = parse_date_iso(att_date, "date")
        if d_err:
            return jsonify({"error": d_err}), 400
        sql += " AND a.Attendance_Date = %s"
        params.append(parsed_date)

    if status:
        if status not in ("Present", "Absent"):
            return jsonify({"error": "status must be Present or Absent."}), 400
        sql += " AND a.Status = %s"
        params.append(status)

    sql += " ORDER BY a.Attendance_Date DESC, c.Course_Code, s.USN"
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"attendance": rows}), 200


@attendance_bp.route("/mark", methods=["POST"])
@role_required("Admin", "Faculty")
def mark_attendance():
    """Mark attendance for one student or a bulk list of students inside a transaction."""
    user = g.current_user
    data = request.get_json(silent=True) or {}

    err = require_non_empty(data, ["Course_ID", "Attendance_Date"])
    if err:
        return jsonify({"error": err}), 400

    course_id, cid_err = parse_int(data.get("Course_ID"), "Course_ID", 1)
    if cid_err:
        return jsonify({"error": cid_err}), 400

    att_date, d_err = parse_date_iso(data.get("Attendance_Date"), "Attendance_Date")
    if d_err:
        return jsonify({"error": d_err}), 400

    course = db.fetch_one(
        "SELECT Course_ID, Faculty_ID FROM COURSE WHERE Course_ID = %s", (course_id,)
    )
    if not course:
        return jsonify({"error": "Selected course does not exist."}), 404

    if user["Role"] == "Faculty" and course["Faculty_ID"] != user["Related_ID"]:
        return jsonify(
            {"error": "Access forbidden: cannot mark attendance for an unassigned course."}
        ), 403

    records = data.get("records")
    if records is None:
        if "Student_ID" in data and "Status" in data:
            records = [{"Student_ID": data["Student_ID"], "Status": data["Status"]}]
        else:
            return jsonify({"error": "Provide 'records' list or Student_ID & Status."}), 400

    if not isinstance(records, list) or len(records) == 0:
        return jsonify({"error": "At least one attendance record is required."}), 400

    cleaned_records = []
    for item in records:
        sid, sid_err = parse_int(item.get("Student_ID"), "Student_ID", 1)
        if sid_err:
            return jsonify({"error": sid_err}), 400
        status = clean_str(item.get("Status"), 7)
        if status not in ("Present", "Absent"):
            return jsonify(
                {"error": "Invalid attendance status. Allowed values: Present or Absent."}
            ), 400
        cleaned_records.append((sid, course_id, att_date, status))

    try:
        with db.get_db_connection(app_user=user["Username"]) as conn:
            cur = conn.cursor()
            try:
                for sid, cid, dt, st in cleaned_records:
                    cur.execute(
                        """
                        INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status)
                        VALUES (%s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE Status = VALUES(Status)
                        """,
                        (sid, cid, dt, st),
                    )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        return jsonify({"error": f"Failed to mark attendance: {exc.msg}"}), 400

    return jsonify(
        {
            "message": f"Saved {len(cleaned_records)} attendance record(s) for {att_date}.",
            "count": len(cleaned_records),
        }
    ), 201


@attendance_bp.route("", methods=["PUT"])
@role_required("Admin", "Faculty")
def update_attendance():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    err = require_non_empty(data, ["Student_ID", "Course_ID", "Attendance_Date", "Status"])
    if err:
        return jsonify({"error": err}), 400

    student_id, s_err = parse_int(data.get("Student_ID"), "Student_ID", 1)
    course_id, c_err = parse_int(data.get("Course_ID"), "Course_ID", 1)
    att_date, d_err = parse_date_iso(data.get("Attendance_Date"), "Attendance_Date")
    status = clean_str(data.get("Status"), 7)

    if s_err or c_err or d_err:
        return jsonify({"error": s_err or c_err or d_err}), 400
    if status not in ("Present", "Absent"):
        return jsonify({"error": "Invalid status. Allowed values: Present or Absent."}), 400

    if user["Role"] == "Faculty" and not _verify_faculty_owns_course(
        user["Related_ID"], course_id
    ):
        return jsonify(
            {"error": "Access forbidden: you are not assigned to this course."}
        ), 403

    existing = db.fetch_one(
        """
        SELECT * FROM ATTENDANCE
        WHERE Student_ID = %s AND Course_ID = %s AND Attendance_Date = %s
        """,
        (student_id, course_id, att_date),
    )
    if not existing:
        return jsonify({"error": "Attendance record not found."}), 404

    try:
        db.execute_write(
            """
            UPDATE ATTENDANCE
            SET Status = %s
            WHERE Student_ID = %s AND Course_ID = %s AND Attendance_Date = %s
            """,
            (status, student_id, course_id, att_date),
            app_user=user["Username"],
        )
    except MySQLError as exc:
        return jsonify({"error": f"Failed to update attendance: {exc.msg}"}), 400

    return jsonify({"message": "Attendance record updated successfully."}), 200


@attendance_bp.route("", methods=["DELETE"])
@role_required("Admin", "Faculty")
def delete_attendance():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    student_id_raw = data.get("Student_ID") or request.args.get("student_id")
    course_id_raw = data.get("Course_ID") or request.args.get("course_id")
    att_date_raw = data.get("Attendance_Date") or request.args.get("date")

    student_id, s_err = parse_int(student_id_raw, "Student_ID", 1)
    course_id, c_err = parse_int(course_id_raw, "Course_ID", 1)
    att_date, d_err = parse_date_iso(att_date_raw, "Attendance_Date")
    if s_err or c_err or d_err:
        return jsonify({"error": s_err or c_err or d_err}), 400

    if user["Role"] == "Faculty" and not _verify_faculty_owns_course(
        user["Related_ID"], course_id
    ):
        return jsonify(
            {"error": "Access forbidden: you are not assigned to this course."}
        ), 403

    res = db.execute_write(
        """
        DELETE FROM ATTENDANCE
        WHERE Student_ID = %s AND Course_ID = %s AND Attendance_Date = %s
        """,
        (student_id, course_id, att_date),
        app_user=user["Username"],
    )
    if res["rowcount"] == 0:
        return jsonify({"error": "Attendance record not found."}), 404

    return jsonify({"message": "Attendance record deleted and logged in AUDIT_LOG."}), 200


@attendance_bp.route("/my", methods=["GET"])
@role_required("Student")
def my_attendance():
    student_id = g.current_user["Related_ID"]
    course_id = request.args.get("course_id")

    sql = """
        SELECT DATE_FORMAT(a.Attendance_Date, '%Y-%m-%d') AS Attendance_Date,
               a.Status, a.Course_ID, c.Course_Code, c.Course_Name, f.Faculty_Name
        FROM ATTENDANCE a
        JOIN COURSE c  ON a.Course_ID  = c.Course_ID
        JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        WHERE a.Student_ID = %s
    """
    params = [student_id]
    if course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        sql += " AND a.Course_ID = %s"
        params.append(cid)

    sql += " ORDER BY a.Attendance_Date DESC, c.Course_Code"
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"attendance": rows}), 200


@attendance_bp.route("/my-percentage", methods=["GET"])
@role_required("Student")
def my_attendance_percentage():
    student_id = g.current_user["Related_ID"]
    per_course = db.fetch_all(
        """
        SELECT c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name,
               COUNT(a.Attendance_Date) AS Total_Classes,
               COALESCE(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END), 0) AS Classes_Attended,
               COALESCE(SUM(CASE WHEN a.Status = 'Absent'  THEN 1 ELSE 0 END), 0) AS Classes_Absent,
               CASE
                   WHEN COUNT(a.Attendance_Date) = 0 THEN NULL
                   ELSE ROUND(SUM(CASE WHEN a.Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.Attendance_Date), 2)
               END AS Attendance_Percentage
        FROM COURSE c
        JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        LEFT JOIN ATTENDANCE a ON a.Course_ID = c.Course_ID AND a.Student_ID = %s
        LEFT JOIN MARKS m      ON m.Course_ID = c.Course_ID AND m.Student_ID = %s
        WHERE (a.Student_ID IS NOT NULL OR m.Student_ID IS NOT NULL)
        GROUP BY c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name
        ORDER BY c.Course_Code
        """,
        (student_id, student_id),
    )

    total_classes = sum(int(r["Total_Classes"]) for r in per_course)
    total_attended = sum(int(r["Classes_Attended"]) for r in per_course)
    overall_pct = (
        round((total_attended * 100.0) / total_classes, 2)
        if total_classes > 0
        else None
    )

    return jsonify(
        {
            "courses": per_course,
            "overall": {
                "Total_Classes": total_classes,
                "Classes_Attended": total_attended,
                "Classes_Absent": total_classes - total_attended,
                "Attendance_Percentage": overall_pct,
            },
        }
    ), 200
