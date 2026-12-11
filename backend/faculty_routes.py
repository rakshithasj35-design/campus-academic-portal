"""Faculty CRUD, search, and profile endpoints."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError
from werkzeug.security import generate_password_hash

import database as db
from middleware import role_required
from validators import clean_str, is_valid_email, is_valid_phone, require_non_empty

faculty_bp = Blueprint("faculty", __name__, url_prefix="/api/faculty")


@faculty_bp.route("/me", methods=["GET"])
@role_required("Faculty")
def get_my_faculty_record():
    faculty = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s",
        (g.current_user["Related_ID"],),
    )
    if not faculty:
        return jsonify({"error": "Faculty profile not found."}), 404
    courses = db.fetch_all(
        "SELECT * FROM COURSE WHERE Faculty_ID = %s ORDER BY Course_Code",
        (g.current_user["Related_ID"],),
    )
    return jsonify({"faculty": faculty, "courses": courses}), 200


@faculty_bp.route("", methods=["GET"])
@role_required("Admin")
def list_faculty():
    q = clean_str(request.args.get("q"))
    dept = clean_str(request.args.get("department"))

    sql = """
        SELECT f.Faculty_ID, f.Faculty_Name, f.Email, f.Phone, f.Department,
               COUNT(c.Course_ID) AS Course_Count
        FROM FACULTY f
        LEFT JOIN COURSE c ON f.Faculty_ID = c.Faculty_ID
        WHERE 1=1
    """
    params = []
    if dept:
        sql += " AND f.Department = %s"
        params.append(dept)
    if q:
        like = f"%{q}%"
        sql += " AND (f.Faculty_Name LIKE %s OR f.Email LIKE %s OR f.Department LIKE %s)"
        params.extend([like, like, like])

    sql += """
        GROUP BY f.Faculty_ID, f.Faculty_Name, f.Email, f.Phone, f.Department
        ORDER BY f.Faculty_Name
    """
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"faculty": rows}), 200


@faculty_bp.route("/<int:faculty_id>", methods=["GET"])
@role_required("Admin")
def get_faculty(faculty_id):
    fac = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
    )
    if not fac:
        return jsonify({"error": "Faculty member not found."}), 404
    courses = db.fetch_all(
        "SELECT * FROM COURSE WHERE Faculty_ID = %s ORDER BY Course_Code",
        (faculty_id,),
    )
    return jsonify({"faculty": fac, "courses": courses}), 200


@faculty_bp.route("", methods=["POST"])
@role_required("Admin")
def create_faculty():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["Faculty_Name", "Email", "Phone", "Department"]
    )
    if err:
        return jsonify({"error": err}), 400

    name = clean_str(data.get("Faculty_Name"), 50)
    email = clean_str(data.get("Email"), 50).lower()
    phone = clean_str(data.get("Phone"), 15)
    dept = clean_str(data.get("Department"), 50)

    if not is_valid_email(email):
        return jsonify({"error": "Invalid email format."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Phone must be 7-15 characters."}), 400

    create_account = bool(data.get("create_account", True))
    initial_password = data.get("password") or "Faculty@123"
    if create_account and len(initial_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    INSERT INTO FACULTY (Faculty_Name, Email, Phone, Department)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (name, email, phone, dept),
                )
                faculty_id = cur.lastrowid
                if create_account:
                    cur.execute(
                        """
                        INSERT INTO USERS (Username, Password_Hash, Role, Related_ID, Account_Status)
                        VALUES (%s, %s, 'Faculty', %s, 'Active')
                        """,
                        (email, generate_password_hash(initial_password), faculty_id),
                    )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "A faculty account with this email already exists."}), 409
        return jsonify({"error": f"Could not create faculty: {exc.msg}"}), 400

    created = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
    )
    return jsonify({"message": "Faculty created successfully.", "faculty": created}), 201


@faculty_bp.route("/<int:faculty_id>", methods=["PUT"])
@role_required("Admin")
def update_faculty(faculty_id):
    existing = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
    )
    if not existing:
        return jsonify({"error": "Faculty member not found."}), 404

    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["Faculty_Name", "Email", "Phone", "Department"]
    )
    if err:
        return jsonify({"error": err}), 400

    name = clean_str(data.get("Faculty_Name"), 50)
    email = clean_str(data.get("Email"), 50).lower()
    phone = clean_str(data.get("Phone"), 15)
    dept = clean_str(data.get("Department"), 50)

    if not is_valid_email(email):
        return jsonify({"error": "Invalid email format."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Phone must be 7-15 characters."}), 400

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    UPDATE FACULTY
                    SET Faculty_Name = %s, Email = %s, Phone = %s, Department = %s
                    WHERE Faculty_ID = %s
                    """,
                    (name, email, phone, dept, faculty_id),
                )
                cur.execute(
                    "UPDATE USERS SET Username = %s WHERE Role = 'Faculty' AND Related_ID = %s",
                    (email, faculty_id),
                )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Email already exists."}), 409
        return jsonify({"error": f"Could not update faculty: {exc.msg}"}), 400

    updated = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
    )
    return jsonify({"message": "Faculty updated successfully.", "faculty": updated}), 200


@faculty_bp.route("/<int:faculty_id>", methods=["DELETE"])
@role_required("Admin")
def delete_faculty(faculty_id):
    existing = db.fetch_one(
        "SELECT * FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
    )
    if not existing:
        return jsonify({"error": "Faculty member not found."}), 404

    try:
        with db.get_db_connection(app_user=g.current_user["Username"]) as conn:
            cur = conn.cursor()
            try:
                cur.execute(
                    "DELETE FROM FACULTY WHERE Faculty_ID = %s", (faculty_id,)
                )
                cur.execute(
                    "DELETE FROM USERS WHERE Role = 'Faculty' AND Related_ID = %s",
                    (faculty_id,),
                )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        if exc.errno == 1451:
            return jsonify(
                {
                    "error": (
                        "Cannot delete faculty member because courses are currently "
                        "assigned to them (FOREIGN KEY restriction)."
                    )
                }
            ), 409
        return jsonify({"error": f"Could not delete faculty: {exc.msg}"}), 400

    return jsonify({"message": "Faculty deleted successfully."}), 200
