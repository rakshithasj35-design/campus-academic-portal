"""Course CRUD, search, and role-scoped course detail endpoints."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError

import database as db
from middleware import login_required, role_required
from validators import clean_str, is_valid_course_code, parse_int, require_non_empty

course_bp = Blueprint("courses", __name__, url_prefix="/api/courses")


@course_bp.route("", methods=["GET"])
@login_required
def list_courses():
    user = g.current_user
    q = clean_str(request.args.get("q"))
    faculty_id = request.args.get("faculty_id")

    params = []

    if user["Role"] == "Faculty":
        sql = """
            SELECT c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, c.Faculty_ID,
                   f.Faculty_Name, f.Department AS Faculty_Department,
                   (SELECT COUNT(DISTINCT a.Student_ID) FROM ATTENDANCE a WHERE a.Course_ID = c.Course_ID) AS Attendance_Students,
                   (SELECT COUNT(*) FROM MARKS m WHERE m.Course_ID = c.Course_ID) AS Marks_Records
            FROM COURSE c
            JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
            WHERE c.Faculty_ID = %s
        """
        params.append(user["Related_ID"])
    elif user["Role"] == "Student":
        sql = """
            SELECT DISTINCT c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, c.Faculty_ID,
                   f.Faculty_Name, f.Department AS Faculty_Department
            FROM COURSE c
            JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
            LEFT JOIN ATTENDANCE a ON a.Course_ID = c.Course_ID AND a.Student_ID = %s
            LEFT JOIN MARKS m      ON m.Course_ID = c.Course_ID AND m.Student_ID = %s
            WHERE (a.Student_ID IS NOT NULL OR m.Student_ID IS NOT NULL)
        """
        params.extend([user["Related_ID"], user["Related_ID"]])
    else:
        sql = """
            SELECT c.Course_ID, c.Course_Code, c.Course_Name, c.Credits, c.Faculty_ID,
                   f.Faculty_Name, f.Department AS Faculty_Department,
                   (SELECT COUNT(DISTINCT a.Student_ID) FROM ATTENDANCE a WHERE a.Course_ID = c.Course_ID) AS Attendance_Students,
                   (SELECT COUNT(*) FROM MARKS m WHERE m.Course_ID = c.Course_ID) AS Marks_Records
            FROM COURSE c
            JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
            WHERE 1=1
        """
        if faculty_id:
            fid, fid_err = parse_int(faculty_id, "faculty_id", 1)
            if fid_err:
                return jsonify({"error": fid_err}), 400
            sql += " AND c.Faculty_ID = %s"
            params.append(fid)

    if q:
        like = f"%{q}%"
        sql += " AND (c.Course_Code LIKE %s OR c.Course_Name LIKE %s OR f.Faculty_Name LIKE %s)"
        params.extend([like, like, like])

    sql += " ORDER BY c.Course_Code"
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"courses": rows}), 200


@course_bp.route("/<int:course_id>", methods=["GET"])
@login_required
def get_course(course_id):
    user = g.current_user
    course = db.fetch_one(
        """
        SELECT c.*, f.Faculty_Name, f.Email AS Faculty_Email, f.Department AS Faculty_Department
        FROM COURSE c
        JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        WHERE c.Course_ID = %s
        """,
        (course_id,),
    )
    if not course:
        return jsonify({"error": "Course not found."}), 404

    if user["Role"] == "Faculty" and course["Faculty_ID"] != user["Related_ID"]:
        return jsonify({"error": "Access forbidden: course is not assigned to you."}), 403

    if user["Role"] == "Student":
        enrolled = db.fetch_one(
            """
            SELECT 1 AS ok
            FROM DUAL
            WHERE EXISTS (SELECT 1 FROM ATTENDANCE WHERE Course_ID = %s AND Student_ID = %s)
               OR EXISTS (SELECT 1 FROM MARKS WHERE Course_ID = %s AND Student_ID = %s)
            """,
            (course_id, user["Related_ID"], course_id, user["Related_ID"]),
        )
        if not enrolled:
            return jsonify({"error": "Access forbidden: you are not enrolled in this course."}), 403

    stats = db.fetch_one(
        """
        SELECT
            (SELECT COUNT(DISTINCT Attendance_Date) FROM ATTENDANCE WHERE Course_ID = %s) AS Classes_Held,
            (SELECT COUNT(DISTINCT Student_ID) FROM ATTENDANCE WHERE Course_ID = %s) AS Attendance_Students,
            (SELECT COUNT(*) FROM MARKS WHERE Course_ID = %s) AS Marks_Count
        """,
        (course_id, course_id, course_id),
    )
    return jsonify({"course": course, "stats": stats}), 200


@course_bp.route("", methods=["POST"])
@role_required("Admin")
def create_course():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["Course_Code", "Course_Name", "Credits", "Faculty_ID"]
    )
    if err:
        return jsonify({"error": err}), 400

    code = clean_str(data.get("Course_Code"), 10).upper()
    name = clean_str(data.get("Course_Name"), 60)
    credits, cred_err = parse_int(data.get("Credits"), "Credits", 1, 10)
    faculty_id, fac_err = parse_int(data.get("Faculty_ID"), "Faculty_ID", 1)

    if not is_valid_course_code(code):
        return jsonify({"error": "Course_Code must be 2-10 alphanumeric characters."}), 400
    if cred_err:
        return jsonify({"error": cred_err}), 400
    if fac_err:
        return jsonify({"error": fac_err}), 400

    if not db.fetch_one("SELECT Faculty_ID FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)):
        return jsonify({"error": "Selected Faculty_ID does not exist."}), 400

    try:
        res = db.execute_write(
            """
            INSERT INTO COURSE (Course_Code, Course_Name, Credits, Faculty_ID)
            VALUES (%s, %s, %s, %s)
            """,
            (code, name, credits, faculty_id),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Course_Code already exists."}), 409
        return jsonify({"error": f"Could not create course: {exc.msg}"}), 400

    created = db.fetch_one(
        """
        SELECT c.*, f.Faculty_Name
        FROM COURSE c JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        WHERE c.Course_ID = %s
        """,
        (res["lastrowid"],),
    )
    return jsonify({"message": "Course created successfully.", "course": created}), 201


@course_bp.route("/<int:course_id>", methods=["PUT"])
@role_required("Admin")
def update_course(course_id):
    existing = db.fetch_one("SELECT * FROM COURSE WHERE Course_ID = %s", (course_id,))
    if not existing:
        return jsonify({"error": "Course not found."}), 404

    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["Course_Code", "Course_Name", "Credits", "Faculty_ID"]
    )
    if err:
        return jsonify({"error": err}), 400

    code = clean_str(data.get("Course_Code"), 10).upper()
    name = clean_str(data.get("Course_Name"), 60)
    credits, cred_err = parse_int(data.get("Credits"), "Credits", 1, 10)
    faculty_id, fac_err = parse_int(data.get("Faculty_ID"), "Faculty_ID", 1)

    if not is_valid_course_code(code):
        return jsonify({"error": "Course_Code must be 2-10 alphanumeric characters."}), 400
    if cred_err:
        return jsonify({"error": cred_err}), 400
    if fac_err:
        return jsonify({"error": fac_err}), 400
    if not db.fetch_one("SELECT Faculty_ID FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)):
        return jsonify({"error": "Selected Faculty_ID does not exist."}), 400

    try:
        db.execute_write(
            """
            UPDATE COURSE
            SET Course_Code = %s, Course_Name = %s, Credits = %s, Faculty_ID = %s
            WHERE Course_ID = %s
            """,
            (code, name, credits, faculty_id, course_id),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Course_Code already exists."}), 409
        return jsonify({"error": f"Could not update course: {exc.msg}"}), 400

    updated = db.fetch_one(
        """
        SELECT c.*, f.Faculty_Name
        FROM COURSE c JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
        WHERE c.Course_ID = %s
        """,
        (course_id,),
    )
    return jsonify({"message": "Course updated successfully.", "course": updated}), 200


@course_bp.route("/<int:course_id>", methods=["DELETE"])
@role_required("Admin")
def delete_course(course_id):
    existing = db.fetch_one("SELECT * FROM COURSE WHERE Course_ID = %s", (course_id,))
    if not existing:
        return jsonify({"error": "Course not found."}), 404

    try:
        db.execute_write(
            "DELETE FROM COURSE WHERE Course_ID = %s",
            (course_id,),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        return jsonify({"error": f"Could not delete course: {exc.msg}"}), 400

    return jsonify({"message": "Course deleted successfully."}), 200
