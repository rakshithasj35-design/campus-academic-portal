"""Admin dashboard statistics, user account management, settings, and DB summary."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError
from werkzeug.security import generate_password_hash

import database as db
from marks_calculator import get_ia_scheme_config
from middleware import role_required
from validators import clean_str, parse_int, require_non_empty

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/dashboard", methods=["GET"])
@role_required("Admin")
def admin_dashboard():
    stats = db.fetch_one(
        """
        SELECT
            (SELECT COUNT(*) FROM SECTION)    AS total_sections,
            (SELECT COUNT(*) FROM STUDENT)    AS total_students,
            (SELECT COUNT(*) FROM FACULTY)    AS total_faculty,
            (SELECT COUNT(*) FROM COURSE)     AS total_courses,
            (SELECT COUNT(*) FROM ATTENDANCE) AS total_attendance_records,
            (SELECT COUNT(*) FROM MARKS)      AS total_marks_records,
            (SELECT COUNT(*) FROM USERS)      AS total_users,
            (SELECT COUNT(*) FROM AUDIT_LOG)  AS total_audit_logs,
            (
                SELECT COUNT(*)
                FROM (
                    SELECT Student_ID, Course_ID
                    FROM ATTENDANCE
                    GROUP BY Student_ID, Course_ID
                    HAVING (SUM(CASE WHEN Status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) < 75.0
                ) shortage
            ) AS shortage_cases
        """
    )
    recent_audit = db.fetch_all(
        """
        SELECT Audit_ID, Action_Type, Table_Name, Record_ID, Old_Value, New_Value,
               Action_By, DATE_FORMAT(Action_Date, '%Y-%m-%d %H:%i:%s') AS Action_Date
        FROM AUDIT_LOG
        ORDER BY Audit_ID DESC
        LIMIT 8
        """
    )
    return jsonify(
        {
            "stats": stats,
            "ia_scheme": get_ia_scheme_config(),
            "recent_audit_logs": recent_audit,
        }
    ), 200


@admin_bp.route("/users", methods=["GET"])
@role_required("Admin")
def list_users():
    role_filter = clean_str(request.args.get("role"))
    q = clean_str(request.args.get("q"))

    sql = """
        SELECT u.User_ID, u.Username, u.Role, u.Related_ID, u.Account_Status,
               DATE_FORMAT(u.Created_At, '%Y-%m-%d %H:%i:%s') AS Created_At,
               CASE
                   WHEN u.Role = 'Student' THEN CONCAT_WS(' ', s.First_Name, s.Last_Name)
                   WHEN u.Role = 'Faculty' THEN f.Faculty_Name
                   ELSE 'System Administrator'
               END AS Display_Name
        FROM USERS u
        LEFT JOIN STUDENT s ON u.Role = 'Student' AND u.Related_ID = s.Student_ID
        LEFT JOIN FACULTY f ON u.Role = 'Faculty' AND u.Related_ID = f.Faculty_ID
        WHERE 1=1
    """
    params = []
    if role_filter in ("Admin", "Faculty", "Student"):
        sql += " AND u.Role = %s"
        params.append(role_filter)
    if q:
        like = f"%{q}%"
        sql += " AND (u.Username LIKE %s OR s.First_Name LIKE %s OR s.Last_Name LIKE %s OR f.Faculty_Name LIKE %s)"
        params.extend([like, like, like, like])

    sql += " ORDER BY u.Role, u.User_ID"
    users = db.fetch_all(sql, tuple(params))
    return jsonify({"users": users}), 200


@admin_bp.route("/users", methods=["POST"])
@role_required("Admin")
def create_user():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(data, ["Username", "Password", "Role"])
    if err:
        return jsonify({"error": err}), 400

    username = clean_str(data.get("Username"), 60)
    password = data.get("Password", "")
    role = clean_str(data.get("Role"))
    related_id = data.get("Related_ID")

    if role not in ("Admin", "Faculty", "Student"):
        return jsonify({"error": "Role must be Admin, Faculty, or Student."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    rel_val = None
    if role in ("Faculty", "Student"):
        rel_val, rel_err = parse_int(related_id, "Related_ID", 1)
        if rel_err:
            return jsonify({"error": rel_err}), 400
        if role == "Student" and not db.fetch_one(
            "SELECT Student_ID FROM STUDENT WHERE Student_ID = %s", (rel_val,)
        ):
            return jsonify({"error": "Linked Student_ID does not exist."}), 400
        if role == "Faculty" and not db.fetch_one(
            "SELECT Faculty_ID FROM FACULTY WHERE Faculty_ID = %s", (rel_val,)
        ):
            return jsonify({"error": "Linked Faculty_ID does not exist."}), 400

    try:
        res = db.execute_write(
            """
            INSERT INTO USERS (Username, Password_Hash, Role, Related_ID, Account_Status)
            VALUES (%s, %s, %s, %s, 'Active')
            """,
            (username, generate_password_hash(password), role, rel_val),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify({"error": "Username already exists."}), 409
        return jsonify({"error": f"Failed to create user: {exc.msg}"}), 400

    created = db.fetch_one(
        "SELECT User_ID, Username, Role, Related_ID, Account_Status, Created_At FROM USERS WHERE User_ID = %s",
        (res["lastrowid"],),
    )
    return jsonify({"message": "User account created.", "user": created}), 201


@admin_bp.route("/users/<int:user_id>", methods=["PUT"])
@role_required("Admin")
def update_user(user_id):
    existing = db.fetch_one("SELECT * FROM USERS WHERE User_ID = %s", (user_id,))
    if not existing:
        return jsonify({"error": "User account not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("Account_Status"))
    new_password = data.get("New_Password")

    if new_status:
        if new_status not in ("Active", "Inactive", "Locked"):
            return jsonify({"error": "Account_Status must be Active, Inactive, or Locked."}), 400
        if user_id == g.current_user["User_ID"] and new_status != "Active":
            return jsonify({"error": "Cannot deactivate your own Admin account."}), 400
        db.execute_write(
            "UPDATE USERS SET Account_Status = %s WHERE User_ID = %s",
            (new_status, user_id),
            app_user=g.current_user["Username"],
        )

    if new_password:
        if len(new_password) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        db.execute_write(
            "UPDATE USERS SET Password_Hash = %s WHERE User_ID = %s",
            (generate_password_hash(new_password), user_id),
            app_user=g.current_user["Username"],
        )

    updated = db.fetch_one(
        "SELECT User_ID, Username, Role, Related_ID, Account_Status, Created_At FROM USERS WHERE User_ID = %s",
        (user_id,),
    )
    return jsonify({"message": "User account updated successfully.", "user": updated}), 200


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@role_required("Admin")
def delete_user(user_id):
    if user_id == g.current_user["User_ID"]:
        return jsonify({"error": "Cannot delete your own logged-in Admin account."}), 400

    res = db.execute_write(
        "DELETE FROM USERS WHERE User_ID = %s",
        (user_id,),
        app_user=g.current_user["Username"],
    )
    if res["rowcount"] == 0:
        return jsonify({"error": "User account not found."}), 404
    return jsonify({"message": "User account deleted."}), 200


@admin_bp.route("/settings", methods=["GET"])
@role_required("Admin")
def get_admin_settings():
    return jsonify({"ia_scheme": get_ia_scheme_config()}), 200


@admin_bp.route("/settings", methods=["PUT"])
@role_required("Admin")
def update_admin_settings():
    data = request.get_json(silent=True) or {}
    ia1_max, e1 = parse_int(data.get("IA1_Max", 30), "IA1_Max", 1, 200)
    ia2_max, e2 = parse_int(data.get("IA2_Max", 30), "IA2_Max", 1, 200)
    ia3_max, e3 = parse_int(data.get("IA3_Max", 30), "IA3_Max", 1, 200)
    asg_max, e4 = parse_int(data.get("Assignment_Max", 20), "Assignment_Max", 0, 200)
    scaled_max, e5 = parse_int(data.get("Scaled_IA_Max", 30), "Scaled_IA_Max", 1, 200)
    if e1 or e2 or e3 or e4 or e5:
        return jsonify({"error": e1 or e2 or e3 or e4 or e5}), 400

    formula = clean_str(data.get("Formula_Type"), 40) or "PENDING_CONFIRMATION"
    if formula not in (
        "PENDING_CONFIRMATION",
        "BEST_TWO_AVG_PLUS_ASSIGNMENT",
        "ALL_THREE_AVG_PLUS_ASSIGNMENT",
        "SUM_ALL",
    ):
        return jsonify({"error": "Invalid Formula_Type."}), 400

    confirmed = bool(data.get("Scheme_Confirmed", False))
    if formula == "PENDING_CONFIRMATION":
        confirmed = False
    notes = clean_str(data.get("Scheme_Notes"), 255) or ""

    db.execute_write(
        """
        UPDATE IA_SCHEME_CONFIG
        SET IA1_Max = %s, IA2_Max = %s, IA3_Max = %s, Assignment_Max = %s,
            Formula_Type = %s, Scaled_IA_Max = %s, Scheme_Confirmed = %s, Scheme_Notes = %s
        WHERE Config_ID = 1
        """,
        (ia1_max, ia2_max, ia3_max, asg_max, formula, scaled_max, confirmed, notes),
        app_user=g.current_user["Username"],
    )
    return jsonify(
        {
            "message": "Configurable IA scheme settings updated.",
            "ia_scheme": get_ia_scheme_config(),
        }
    ), 200


@admin_bp.route("/audit-logs", methods=["GET"])
@role_required("Admin")
def get_audit_logs():
    rows = db.fetch_all(
        """
        SELECT Audit_ID, Action_Type, Table_Name, Record_ID, Old_Value, New_Value,
               Action_By, DATE_FORMAT(Action_Date, '%Y-%m-%d %H:%i:%s') AS Action_Date
        FROM AUDIT_LOG
        ORDER BY Audit_ID DESC
        LIMIT 100
        """
    )
    return jsonify({"audit_logs": rows}), 200


@admin_bp.route("/db-summary", methods=["GET"])
@role_required("Admin")
def get_db_summary():
    tables = db.fetch_all(
        """
        SELECT TABLE_NAME, TABLE_ROWS, ENGINE
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = 'student_attendance_management'
        ORDER BY TABLE_NAME
        """
    )
    triggers = db.fetch_all("SHOW TRIGGERS")
    procedures = db.fetch_all(
        "SHOW PROCEDURE STATUS WHERE Db = 'student_attendance_management'"
    )
    constraints = db.fetch_all(
        """
        SELECT TABLE_NAME, CONSTRAINT_NAME, CONSTRAINT_TYPE
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = 'student_attendance_management'
        ORDER BY TABLE_NAME, CONSTRAINT_TYPE
        """
    )
    return jsonify(
        {
            "tables": tables,
            "triggers": [
                {"Trigger": t["Trigger"], "Event": t["Event"], "Table": t["Table"], "Timing": t["Timing"]}
                for t in triggers
            ],
            "procedures": [{"Name": p["Name"], "Type": p["Type"]} for p in procedures],
            "constraints": constraints,
        }
    ), 200
