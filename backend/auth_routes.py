"""Authentication, registration, profile management, and password-info routes."""

from flask import Blueprint, g, jsonify, request, session
from mysql.connector import Error as MySQLError
from werkzeug.security import check_password_hash, generate_password_hash

from config import Config
import database as db
from middleware import load_authenticated_user, login_required
from validators import (
    clean_str,
    is_valid_email,
    is_valid_phone,
    is_valid_usn,
    parse_int,
    require_non_empty,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _build_profile_payload(user):
    """Attach role-specific entity details without exposing Password_Hash."""
    profile = {
        "User_ID": user["User_ID"],
        "Username": user["Username"],
        "Role": user["Role"],
        "Related_ID": user["Related_ID"],
        "Account_Status": user["Account_Status"],
        "Created_At": str(user["Created_At"]),
        "details": None,
    }
    if user["Role"] == "Student" and user["Related_ID"]:
        profile["details"] = db.fetch_one(
            """
            SELECT s.Student_ID, s.First_Name, s.Middle_Name, s.Last_Name,
                   CONCAT_WS(' ', s.First_Name, s.Middle_Name, s.Last_Name) AS Full_Name,
                   s.USN, s.Email, s.Phone, s.Section_ID,
                   sec.Section_Name, sec.Semester, sec.Department
            FROM STUDENT s
            JOIN SECTION sec ON s.Section_ID = sec.Section_ID
            WHERE s.Student_ID = %s
            """,
            (user["Related_ID"],),
        )
    elif user["Role"] == "Faculty" and user["Related_ID"]:
        profile["details"] = db.fetch_one(
            """
            SELECT Faculty_ID, Faculty_Name, Email, Phone, Department
            FROM FACULTY
            WHERE Faculty_ID = %s
            """,
            (user["Related_ID"],),
        )
    elif user["Role"] == "Admin":
        profile["details"] = {
            "Title": "System Administrator",
            "Username": user["Username"],
            "Permissions": "Full database & user administration",
        }
    return profile


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(data, ["username", "password"])
    if err:
        return jsonify({"error": err}), 400

    username = data["username"].strip()
    password = data["password"]
    expected_role = clean_str(data.get("expected_role"))
    if expected_role and expected_role not in ("Admin", "Faculty", "Student"):
        return jsonify({"error": "Invalid login role specified."}), 400

    user = db.fetch_one(
        """
        SELECT User_ID, Username, Password_Hash, Role, Related_ID, Account_Status, Created_At
        FROM USERS
        WHERE LOWER(Username) = LOWER(%s)
        """,
        (username,),
    )

    if not user or not check_password_hash(user["Password_Hash"], password):
        return jsonify({"error": "Invalid username or password."}), 401

    if user["Account_Status"] != "Active":
        return jsonify(
            {
                "error": f"Account is currently '{user['Account_Status']}'. Contact Admin."
            }
        ), 403

    if expected_role and user["Role"] != expected_role:
        session.clear()
        return jsonify(
            {
                "error": (
                    f"Access denied: this login page is for {expected_role} accounts only. "
                    f"Please use the {user['Role']} Login page."
                )
            }
        ), 403

    session.clear()
    session.permanent = True
    session["user_id"] = user["User_ID"]
    session["role"] = user["Role"]
    session["related_id"] = user["Related_ID"]
    session["username"] = user["Username"]

    return jsonify(
        {
            "message": "Login successful.",
            "user": _build_profile_payload(user),
        }
    ), 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
def me():
    user = load_authenticated_user()
    if not user:
        return jsonify({"authenticated": False, "user": None}), 200
    return jsonify({"authenticated": True, "user": _build_profile_payload(user)}), 200


@auth_bp.route("/register", methods=["POST"])
def register_student():
    """Self-registration for Students only inside a single DB transaction."""
    if not Config.ALLOW_STUDENT_REGISTRATION:
        return jsonify({"error": "Student self-registration is currently disabled."}), 403

    data = request.get_json(silent=True) or {}
    err = require_non_empty(
        data, ["first_name", "last_name", "usn", "email", "phone", "section_id", "password"]
    )
    if err:
        return jsonify({"error": err}), 400

    first_name = clean_str(data.get("first_name"), 30)
    middle_name = clean_str(data.get("middle_name"), 30)
    last_name = clean_str(data.get("last_name"), 30)
    usn = clean_str(data.get("usn"), 15).upper()
    email = clean_str(data.get("email"), 50).lower()
    phone = clean_str(data.get("phone"), 15)
    password = data.get("password", "")

    if not is_valid_usn(usn):
        return jsonify({"error": "USN must be 4-15 alphanumeric characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Invalid email address format."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Phone must be 7-15 digits/characters."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    section_id, sec_err = parse_int(data.get("section_id"), "section_id", min_val=1)
    if sec_err:
        return jsonify({"error": sec_err}), 400

    section = db.fetch_one(
        "SELECT Section_ID FROM SECTION WHERE Section_ID = %s", (section_id,)
    )
    if not section:
        return jsonify({"error": "Selected section does not exist."}), 400

    existing_user = db.fetch_one(
        "SELECT User_ID FROM USERS WHERE LOWER(Username) = LOWER(%s)", (usn,)
    )
    if existing_user:
        return jsonify({"error": "An account with this USN already exists."}), 409

    existing_student = db.fetch_one(
        "SELECT Student_ID FROM STUDENT WHERE USN = %s OR LOWER(Email) = LOWER(%s)",
        (usn, email),
    )
    if existing_student:
        return jsonify(
            {"error": "A student with this USN or Email is already registered."}
        ), 409

    password_hash = generate_password_hash(password)

    try:
        with db.get_db_connection(app_user=usn) as conn:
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
                cur.execute(
                    """
                    INSERT INTO USERS (Username, Password_Hash, Role, Related_ID, Account_Status)
                    VALUES (%s, %s, 'Student', %s, 'Active')
                    """,
                    (usn, password_hash, student_id),
                )
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                cur.close()
    except MySQLError as exc:
        return jsonify({"error": f"Registration failed: {exc.msg}"}), 400

    return jsonify(
        {
            "message": "Student registration successful. You can now sign in with your USN.",
            "username": usn,
        }
    ), 201


@auth_bp.route("/forgot-password-info", methods=["GET"])
def forgot_password_info():
    """Transparently explain password reset limitation and Admin recovery workflow."""
    return jsonify(
        {
            "email_reset_configured": False,
            "message": (
                "Automated email-based password reset is not configured in this local academic "
                "deployment. To maintain security and prevent unauthorized account takeover, "
                "password resets are handled safely by the System Administrator."
            ),
            "instructions": [
                "Contact your department Admin or Academic Coordinator.",
                "Admin signs into the Admin Portal -> Manage User Accounts.",
                "Admin selects your account and sets a temporary password securely.",
                "Sign in with the temporary password and update your password from your Profile page.",
            ],
        }
    ), 200


@auth_bp.route("/profile", methods=["PUT"])
@login_required
def update_own_profile():
    """Allow an authenticated user to update their permitted personal info or password."""
    user = g.current_user
    data = request.get_json(silent=True) or {}

    if data.get("new_password"):
        current_pw = data.get("current_password", "")
        new_pw = data.get("new_password", "")
        if len(new_pw) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        full_user = db.fetch_one(
            "SELECT Password_Hash FROM USERS WHERE User_ID = %s", (user["User_ID"],)
        )
        if not check_password_hash(full_user["Password_Hash"], current_pw):
            return jsonify({"error": "Current password is incorrect."}), 400
        db.execute_write(
            "UPDATE USERS SET Password_Hash = %s WHERE User_ID = %s",
            (generate_password_hash(new_pw), user["User_ID"]),
            app_user=user["Username"],
        )

    if user["Role"] == "Student" and user["Related_ID"]:
        email = clean_str(data.get("email"), 50)
        phone = clean_str(data.get("phone"), 15)
        if email or phone:
            existing = db.fetch_one(
                "SELECT Email, Phone FROM STUDENT WHERE Student_ID = %s",
                (user["Related_ID"],),
            )
            new_email = email.lower() if email else existing["Email"]
            new_phone = phone if phone else existing["Phone"]
            if not is_valid_email(new_email):
                return jsonify({"error": "Invalid email address."}), 400
            if not is_valid_phone(new_phone):
                return jsonify({"error": "Invalid phone number."}), 400
            try:
                db.execute_write(
                    "UPDATE STUDENT SET Email = %s, Phone = %s WHERE Student_ID = %s",
                    (new_email, new_phone, user["Related_ID"]),
                    app_user=user["Username"],
                )
            except MySQLError as exc:
                return jsonify({"error": f"Could not update profile: {exc.msg}"}), 400

    elif user["Role"] == "Faculty" and user["Related_ID"]:
        faculty_name = clean_str(data.get("faculty_name"), 50)
        email = clean_str(data.get("email"), 50)
        phone = clean_str(data.get("phone"), 15)
        if faculty_name or email or phone:
            existing = db.fetch_one(
                "SELECT Faculty_Name, Email, Phone FROM FACULTY WHERE Faculty_ID = %s",
                (user["Related_ID"],),
            )
            new_name = faculty_name or existing["Faculty_Name"]
            new_email = email.lower() if email else existing["Email"]
            new_phone = phone if phone else existing["Phone"]
            if not is_valid_email(new_email):
                return jsonify({"error": "Invalid email address."}), 400
            if not is_valid_phone(new_phone):
                return jsonify({"error": "Invalid phone number."}), 400
            try:
                db.execute_write(
                    """
                    UPDATE FACULTY
                    SET Faculty_Name = %s, Email = %s, Phone = %s
                    WHERE Faculty_ID = %s
                    """,
                    (new_name, new_email, new_phone, user["Related_ID"]),
                    app_user=user["Username"],
                )
            except MySQLError as exc:
                return jsonify({"error": f"Could not update profile: {exc.msg}"}), 400

    refreshed = load_authenticated_user()
    return jsonify(
        {
            "message": "Profile updated successfully.",
            "user": _build_profile_payload(refreshed),
        }
    ), 200
