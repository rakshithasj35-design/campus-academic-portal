"""Internal marks CRUD, configurable scheme inspection, and student views."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError

import database as db
from marks_calculator import enrich_marks_row, get_ia_scheme_config
from middleware import login_required, role_required
from validators import parse_int, require_non_empty

marks_bp = Blueprint("marks", __name__, url_prefix="/api/marks")


def _verify_faculty_owns_course(faculty_id, course_id):
    return db.fetch_one(
        "SELECT Course_ID FROM COURSE WHERE Course_ID = %s AND Faculty_ID = %s",
        (course_id, faculty_id),
    )


@marks_bp.route("/scheme", methods=["GET"])
@login_required
def get_scheme():
    return jsonify({"scheme": get_ia_scheme_config()}), 200


@marks_bp.route("", methods=["GET"])
@role_required("Admin", "Faculty")
def list_marks():
    user = g.current_user
    course_id = request.args.get("course_id")
    student_id = request.args.get("student_id")
    section_id = request.args.get("section_id")

    sql = """
        SELECT m.Marks_ID, m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks,
               m.Student_ID, m.Course_ID,
               s.USN, CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Student_Name,
               sec.Section_ID, sec.Section_Name, sec.Semester,
               c.Course_Code, c.Course_Name, f.Faculty_Name
        FROM MARKS m
        JOIN STUDENT s   ON m.Student_ID = s.Student_ID
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        JOIN COURSE c    ON m.Course_ID  = c.Course_ID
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
            sql += " AND m.Course_ID = %s"
            params.append(cid)
        else:
            sql += " AND c.Faculty_ID = %s"
            params.append(user["Related_ID"])
    elif course_id:
        cid, cid_err = parse_int(course_id, "course_id", 1)
        if cid_err:
            return jsonify({"error": cid_err}), 400
        sql += " AND m.Course_ID = %s"
        params.append(cid)

    if student_id:
        sid, sid_err = parse_int(student_id, "student_id", 1)
        if sid_err:
            return jsonify({"error": sid_err}), 400
        sql += " AND m.Student_ID = %s"
        params.append(sid)

    if section_id:
        sec_id, sec_err = parse_int(section_id, "section_id", 1)
        if sec_err:
            return jsonify({"error": sec_err}), 400
        sql += " AND sec.Section_ID = %s"
        params.append(sec_id)

    sql += " ORDER BY c.Course_Code, s.USN"
    rows = db.fetch_all(sql, tuple(params))
    scheme = get_ia_scheme_config()
    enriched = [enrich_marks_row(r, scheme) for r in rows]
    return jsonify({"marks": enriched, "scheme": scheme}), 200


@marks_bp.route("", methods=["POST"])
@role_required("Admin", "Faculty")
def upsert_marks():
    """Create or update internal marks for a student in a course."""
    user = g.current_user
    data = request.get_json(silent=True) or {}

    err = require_non_empty(data, ["Student_ID", "Course_ID"])
    if err:
        return jsonify({"error": err}), 400

    student_id, s_err = parse_int(data.get("Student_ID"), "Student_ID", 1)
    course_id, c_err = parse_int(data.get("Course_ID"), "Course_ID", 1)
    if s_err or c_err:
        return jsonify({"error": s_err or c_err}), 400

    course = db.fetch_one(
        "SELECT Course_ID, Faculty_ID FROM COURSE WHERE Course_ID = %s", (course_id,)
    )
    if not course:
        return jsonify({"error": "Course not found."}), 404
    if user["Role"] == "Faculty" and course["Faculty_ID"] != user["Related_ID"]:
        return jsonify(
            {"error": "Access forbidden: you are not assigned to this course."}
        ), 403

    if not db.fetch_one("SELECT Student_ID FROM STUDENT WHERE Student_ID = %s", (student_id,)):
        return jsonify({"error": "Student not found."}), 404

    scheme = get_ia_scheme_config()
    ia1, e1 = parse_int(data.get("IA1_Marks", 0), "IA1_Marks", 0, scheme["IA1_Max"])
    ia2, e2 = parse_int(data.get("IA2_Marks", 0), "IA2_Marks", 0, scheme["IA2_Max"])
    ia3, e3 = parse_int(data.get("IA3_Marks", 0), "IA3_Marks", 0, scheme["IA3_Max"])
    asg, e4 = parse_int(
        data.get("Assignment_Marks", 0), "Assignment_Marks", 0, scheme["Assignment_Max"]
    )
    if e1 or e2 or e3 or e4:
        return jsonify({"error": e1 or e2 or e3 or e4}), 400

    existing = db.fetch_one(
        "SELECT Marks_ID FROM MARKS WHERE Student_ID = %s AND Course_ID = %s",
        (student_id, course_id),
    )

    try:
        if existing:
            db.execute_write(
                """
                UPDATE MARKS
                SET IA1_Marks = %s, IA2_Marks = %s, IA3_Marks = %s, Assignment_Marks = %s
                WHERE Marks_ID = %s
                """,
                (ia1, ia2, ia3, asg, existing["Marks_ID"]),
                app_user=user["Username"],
            )
            marks_id = existing["Marks_ID"]
            status_code = 200
            msg = "Internal marks updated successfully."
        else:
            res = db.execute_write(
                """
                INSERT INTO MARKS
                    (IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks, Student_ID, Course_ID)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (ia1, ia2, ia3, asg, student_id, course_id),
                app_user=user["Username"],
            )
            marks_id = res["lastrowid"]
            status_code = 201
            msg = "Internal marks saved successfully."
    except MySQLError as exc:
        return jsonify({"error": f"Failed to save marks: {exc.msg}"}), 400

    saved = db.fetch_one(
        """
        SELECT m.*, s.USN, CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
               c.Course_Code, c.Course_Name
        FROM MARKS m
        JOIN STUDENT s ON m.Student_ID = s.Student_ID
        JOIN COURSE c  ON m.Course_ID  = c.Course_ID
        WHERE m.Marks_ID = %s
        """,
        (marks_id,),
    )
    return jsonify(
        {"message": msg, "marks": enrich_marks_row(saved, scheme)}
    ), status_code


@marks_bp.route("/<int:marks_id>", methods=["PUT"])
@role_required("Admin", "Faculty")
def update_marks_by_id(marks_id):
    user = g.current_user
    existing = db.fetch_one(
        """
        SELECT m.*, c.Faculty_ID
        FROM MARKS m JOIN COURSE c ON m.Course_ID = c.Course_ID
        WHERE m.Marks_ID = %s
        """,
        (marks_id,),
    )
    if not existing:
        return jsonify({"error": "Marks record not found."}), 404

    if user["Role"] == "Faculty" and existing["Faculty_ID"] != user["Related_ID"]:
        return jsonify(
            {"error": "Access forbidden: you are not assigned to this course."}
        ), 403

    data = request.get_json(silent=True) or {}
    scheme = get_ia_scheme_config()
    ia1, e1 = parse_int(
        data.get("IA1_Marks", existing["IA1_Marks"]), "IA1_Marks", 0, scheme["IA1_Max"]
    )
    ia2, e2 = parse_int(
        data.get("IA2_Marks", existing["IA2_Marks"]), "IA2_Marks", 0, scheme["IA2_Max"]
    )
    ia3, e3 = parse_int(
        data.get("IA3_Marks", existing["IA3_Marks"]), "IA3_Marks", 0, scheme["IA3_Max"]
    )
    asg, e4 = parse_int(
        data.get("Assignment_Marks", existing["Assignment_Marks"]),
        "Assignment_Marks",
        0,
        scheme["Assignment_Max"],
    )
    if e1 or e2 or e3 or e4:
        return jsonify({"error": e1 or e2 or e3 or e4}), 400

    try:
        db.execute_write(
            """
            UPDATE MARKS
            SET IA1_Marks = %s, IA2_Marks = %s, IA3_Marks = %s, Assignment_Marks = %s
            WHERE Marks_ID = %s
            """,
            (ia1, ia2, ia3, asg, marks_id),
            app_user=user["Username"],
        )
    except MySQLError as exc:
        return jsonify({"error": f"Failed to update marks: {exc.msg}"}), 400

    updated = db.fetch_one(
        """
        SELECT m.*, s.USN, CONCAT_WS(' ', s.First_Name, s.Last_Name) AS Student_Name,
               c.Course_Code, c.Course_Name
        FROM MARKS m
        JOIN STUDENT s ON m.Student_ID = s.Student_ID
        JOIN COURSE c  ON m.Course_ID  = c.Course_ID
        WHERE m.Marks_ID = %s
        """,
        (marks_id,),
    )
    return jsonify(
        {
            "message": "Internal marks updated successfully.",
            "marks": enrich_marks_row(updated, scheme),
        }
    ), 200


@marks_bp.route("/<int:marks_id>", methods=["DELETE"])
@role_required("Admin")
def delete_marks_by_id(marks_id):
    res = db.execute_write(
        "DELETE FROM MARKS WHERE Marks_ID = %s",
        (marks_id,),
        app_user=g.current_user["Username"],
    )
    if res["rowcount"] == 0:
        return jsonify({"error": "Marks record not found."}), 404
    return jsonify({"message": "Marks record deleted."}), 200


@marks_bp.route("/my", methods=["GET"])
@role_required("Student")
def my_marks():
    student_id = g.current_user["Related_ID"]
    rows = db.fetch_all(
        """
        SELECT m.Marks_ID, m.IA1_Marks, m.IA2_Marks, m.IA3_Marks, m.Assignment_Marks,
               m.Student_ID, m.Course_ID,
               c.Course_Code, c.Course_Name, c.Credits, f.Faculty_Name
        FROM MARKS m
        JOIN COURSE c  ON m.Course_ID  = c.Course_ID
        JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        WHERE m.Student_ID = %s
        ORDER BY c.Course_Code
        """,
        (student_id,),
    )
    scheme = get_ia_scheme_config()
    enriched = [enrich_marks_row(r, scheme) for r in rows]
    return jsonify({"marks": enriched, "scheme": scheme}), 200
