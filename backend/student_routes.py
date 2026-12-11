"""Student CRUD, search, and role-scoped detail endpoints."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError
from werkzeug.security import generate_password_hash

import database as db
from middleware import login_required, role_required
from validators import (
    clean_str,
    is_valid_email,
    is_valid_phone,
    is_valid_usn,
    parse_int,
    require_non_empty,
)

student_bp = Blueprint("students", __name__, url_prefix="/api/students")


@student_bp.route("/me", methods=["GET"])
@role_required("Student")
def get_my_student_record():
    student_id = g.current_user["Related_ID"]
    student = db.fetch_one(
        """
        SELECT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
               CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
               s.USN, s.Email, s.Phone, s.Section_ID,
               sec.Section_Name, sec.Semester, sec.Department
        FROM STUDENT s
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        WHERE s.Student_ID = %s
        """,
        (student_id,),
    )
    if not student:
        return jsonify({"error": "Student profile not linked."}), 404
    return jsonify({"student": student}), 200


@student_bp.route("", methods=["GET"])
@role_required("Admin", "Faculty")
def list_students():
    user = g.current_user
    q = clean_str(request.args.get("q"))
    section_id = request.args.get("section_id")
    course_id = request.args.get("course_id")
    department = clean_str(request.args.get("department"))

    params = []

    if user["Role"] == "Faculty":
        faculty_id = user["Related_ID"]
        if course_id:
            cid, cid_err = parse_int(course_id, "course_id", 1)
            if cid_err:
                return jsonify({"error": cid_err}), 400
            course = db.fetch_one(
                "SELECT Course_ID FROM COURSE WHERE Course_ID = %s AND Faculty_ID = %s",
                (cid, faculty_id),
            )
            if not course:
                return jsonify(
                    {"error": "Access forbidden: you are not assigned to this course."}
                ), 403

        # If faculty filters by section_id (e.g., while marking attendance for an assigned course),
        # verify they have at least one course in that section's department or return section students.
        if section_id:
            sid, sid_err = parse_int(section_id, "section_id", 1)
            if sid_err:
                return jsonify({"error": sid_err}), 400
            sql = """
                SELECT DISTINCT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
                       CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
                       s.USN, s.Email, s.Phone, s.Section_ID,
                       sec.Section_Name, sec.Semester, sec.Department
                FROM STUDENT s
                JOIN SECTION sec ON s.Section_ID = sec.Section_ID
                WHERE s.Section_ID = %s
                  AND EXISTS (
                      SELECT 1
                      FROM COURSE c
                      JOIN FACULTY f ON c.Faculty_ID = f.Faculty_ID
                      WHERE c.Faculty_ID = %s
                        AND (f.Department = sec.Department OR EXISTS (
                            SELECT 1 FROM ATTENDANCE a WHERE a.Course_ID = c.Course_ID AND a.Student_ID = s.Student_ID
                        ) OR EXISTS (
                            SELECT 1 FROM MARKS m WHERE m.Course_ID = c.Course_ID AND m.Student_ID = s.Student_ID
                        ))
                  )
            """
            params.extend([sid, faculty_id])
        else:
            sql = """
                SELECT DISTINCT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
                       CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
                       s.USN, s.Email, s.Phone, s.Section_ID,
                       sec.Section_Name, sec.Semester, sec.Department
                FROM STUDENT s
                JOIN SECTION sec ON s.Section_ID = sec.Section_ID
                JOIN COURSE c ON c.Faculty_ID = %s
                LEFT JOIN ATTENDANCE a ON a.Student_ID = s.Student_ID AND a.Course_ID = c.Course_ID
                LEFT JOIN MARKS m      ON m.Student_ID = s.Student_ID AND m.Course_ID = c.Course_ID
                WHERE (a.Student_ID IS NOT NULL OR m.Student_ID IS NOT NULL)
            """
            params.append(faculty_id)
            if course_id:
                sql += " AND c.Course_ID = %s"
                params.append(int(course_id))
    else:
        sql = """
            SELECT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
                   CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
                   s.USN, s.Email, s.Phone, s.Section_ID,
                   sec.Section_Name, sec.Semester, sec.Department
            FROM STUDENT s
            JOIN SECTION sec ON s.Section_ID = sec.Section_ID
            WHERE 1=1
        """
        if section_id:
            sid, sid_err = parse_int(section_id, "section_id", 1)
            if sid_err:
                return jsonify({"error": sid_err}), 400
            sql += " AND s.Section_ID = %s"
            params.append(sid)

    if department:
        sql += " AND sec.Department = %s"
        params.append(department)

    if q:
        like = f"%{q}%"
        sql += (
            " AND (s.USN LIKE %s OR s.First_Name LIKE %s OR s.Middle_Name LIKE %s "
            "OR s.Last_Name LIKE %s OR s.Email LIKE %s)"
        )
        params.extend([like, like, like, like, like])

    sql += " ORDER BY s.USN"
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"students": rows}), 200


@student_bp.route("/<int:student_id>", methods=["GET"])
@login_required
def get_student(student_id):
    user = g.current_user
    if user["Role"] == "Student" and user["Related_ID"] != student_id:
        return jsonify({"error": "Access forbidden: cannot view another student's records."}), 403

    if user["Role"] == "Faculty":
        authorized = db.fetch_one(
            """
            SELECT 1 AS ok
            FROM COURSE c
            WHERE c.Faculty_ID = %s
              AND (
                  EXISTS (SELECT 1 FROM ATTENDANCE a WHERE a.Course_ID = c.Course_ID AND a.Student_ID = %s)
                  OR EXISTS (SELECT 1 FROM MARKS m WHERE m.Course_ID = c.Course_ID AND m.Student_ID = %s)
              )
            LIMIT 1
            """,
            (user["Related_ID"], student_id, student_id),
        )
        if not authorized:
            return jsonify(
                {"error": "Access forbidden: student is not in your assigned courses."}
            ), 403

    student = db.fetch_one(
        """
        SELECT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
               CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
               s.USN, s.Email, s.Phone, s.Section_ID,
               sec.Section_Name, sec.Semester, sec.Department
        FROM STUDENT s
        JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        WHERE s.Student_ID = %s
        """,
        (student_id,),
    )
    if not student:
        return jsonify({"error": "Student not found."}), 404

    academic_info = db.call_procedure("sp_get_student_academic_info", (student_id,))
    courses = academic_info[1] if len(academic_info) > 1 else []
    return jsonify({"student": student, "courses": courses}), 200


@student_bp.route("", methods=["POST"])
@role_required("Admin")
def create_student():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["First_Name", "Last_Name", "USN", "Email", "Phone", "Section_ID"]
    )
    if err:
        return jsonify({"error": err}), 400

    first_name = clean_str(data.get("First_Name"), 30)
    middle_name = clean_str(data.get("Middle_Name"), 30)
    last_name = clean_str(data.get("Last_Name"), 30)
    usn = clean_str(data.get("USN"), 15).upper()
    email = clean_str(data.get("Email"), 50).lower()
    phone = clean_str(data.get("Phone"), 15)
    section_id, sec_err = parse_int(data.get("Section_ID"), "Section_ID", 1)

    if sec_err:
        return jsonify({"error": sec_err}), 400
    if not is_valid_usn(usn):
        return jsonify({"error": "USN must be 4-15 alphanumeric characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Invalid email format."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Phone must be 7-15 characters."}), 400

    if not db.fetch_one("SELECT Section_ID FROM SECTION WHERE Section_ID = %s", (section_id,)):
        return jsonify({"error": "Selected Section_ID does not exist."}), 400

    create_account = bool(data.get("create_account", True))
    initial_password = data.get("password") or "Student@123"
    if create_account and len(initial_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    INSERT INTO STUDENT
                        (First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (first_name, middle_name, last_name, usn, email, phone, section_id),
                )
                student_id = cur.lastrowid
                if create_account:
                    cur.execute(
                        """
                        INSERT INTO USERS (Username, Password_Hash, Role, Related_ID, Account_Status)
                        VALUES (%s, %s, 'Student', %s, 'Active')
                        """,
                        (usn, generate_password_hash(initial_password), student_id),
                    )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Duplicate USN or Email already exists."}), 409
        return jsonify({"error": f"Could not create student: {exc.msg}"}), 400

    created = db.fetch_one(
        """
        SELECT s.*, sec.Section_Name, sec.Semester, sec.Department
        FROM STUDENT s JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        WHERE s.Student_ID = %s
        """,
        (student_id,),
    )
    return jsonify({"message": "Student created successfully.", "student": created}), 201


@student_bp.route("/<int:student_id>", methods=["PUT"])
@role_required("Admin")
def update_student(student_id):
    existing = db.fetch_one(
        "SELECT * FROM STUDENT WHERE Student_ID = %s", (student_id,)
    )
    if not existing:
        return jsonify({"error": "Student not found."}), 404

    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["First_Name", "Last_Name", "USN", "Email", "Phone", "Section_ID"]
    )
    if err:
        return jsonify({"error": err}), 400

    first_name = clean_str(data.get("First_Name"), 30)
    middle_name = clean_str(data.get("Middle_Name"), 30)
    last_name = clean_str(data.get("Last_Name"), 30)
    usn = clean_str(data.get("USN"), 15).upper()
    email = clean_str(data.get("Email"), 50).lower()
    phone = clean_str(data.get("Phone"), 15)
    section_id, sec_err = parse_int(data.get("Section_ID"), "Section_ID", 1)

    if sec_err:
        return jsonify({"error": sec_err}), 400
    if not is_valid_usn(usn):
        return jsonify({"error": "USN must be 4-15 alphanumeric characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Invalid email format."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Phone must be 7-15 characters."}), 400
    if not db.fetch_one("SELECT Section_ID FROM SECTION WHERE Section_ID = %s", (section_id,)):
        return jsonify({"error": "Selected Section_ID does not exist."}), 400

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    UPDATE STUDENT
                    SET First_Name = %s, Middle_Name = %s, Last_Name = %s,
                        USN = %s, Email = %s, Phone = %s, Section_ID = %s
                    WHERE Student_ID = %s
                    """,
                    (
                        first_name,
                        middle_name,
                        last_name,
                        usn,
                        email,
                        phone,
                        section_id,
                        student_id,
                    ),
                )
                # Keep linked student login username synced if USN changed
                cur.execute(
                    """
                    UPDATE USERS
                    SET Username = %s
                    WHERE Role = 'Student' AND Related_ID = %s
                    """,
                    (usn, student_id),
                )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Duplicate USN or Email already exists."}), 409
        return jsonify({"error": f"Could not update student: {exc.msg}"}), 400

    updated = db.fetch_one(
        """
        SELECT s.*, sec.Section_Name, sec.Semester, sec.Department
        FROM STUDENT s JOIN SECTION sec ON s.Section_ID = sec.Section_ID
        WHERE s.Student_ID = %s
        """,
        (student_id,),
    )
    return jsonify({"message": "Student updated successfully.", "student": updated}), 200


@student_bp.route("/<int:student_id>", methods=["DELETE"])
@role_required("Admin")
def delete_student(student_id):
    existing = db.fetch_one(
        "SELECT * FROM STUDENT WHERE Student_ID = %s", (student_id,)
    )
    if not existing:
        return jsonify({"error": "Student not found."}), 404

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    "DELETE FROM USERS WHERE Role = 'Student' AND Related_ID = %s",
                    (student_id,),
                )
                cur.execute(
                    "DELETE FROM STUDENT WHERE Student_ID = %s", (student_id,)
                )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        return jsonify({"error": f"Could not delete student: {exc.msg}"}), 400

    return jsonify({"message": "Student and linked user account deleted successfully."}), 200
