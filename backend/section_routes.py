"""Section management and public section listing endpoints."""

from flask import Blueprint, g, jsonify, request
from mysql.connector import Error as MySQLError

import database as db
from middleware import login_required, role_required
from validators import clean_str, parse_int, require_non_empty

section_bp = Blueprint("sections", __name__, url_prefix="/api/sections")


@section_bp.route("/public", methods=["GET"])
def list_public_sections():
    """Return available sections for the student registration form."""
    rows = db.fetch_all(
        """
        SELECT Section_ID, Section_Name, Semester, Department
        FROM SECTION
        ORDER BY Department, Semester, Section_Name
        """
    )
    return jsonify({"sections": rows}), 200


@section_bp.route("", methods=["GET"])
@login_required
def list_sections():
    q = clean_str(request.args.get("q"))
    dept = clean_str(request.args.get("department"))
    sem = request.args.get("semester")

    sql = """
        SELECT sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department,
               COUNT(s.Student_ID) AS Student_Count
        FROM SECTION sec
        LEFT JOIN STUDENT s ON sec.Section_ID = s.Section_ID
        WHERE 1=1
    """
    params = []
    if q:
        like = f"%{q}%"
        sql += " AND (sec.Section_Name LIKE %s OR sec.Department LIKE %s)"
        params.extend([like, like])
    if dept:
        sql += " AND sec.Department = %s"
        params.append(dept)
    if sem:
        sem_val, sem_err = parse_int(sem, "semester", 1, 8)
        if sem_err:
            return jsonify({"error": sem_err}), 400
        sql += " AND sec.Semester = %s"
        params.append(sem_val)

    sql += """
        GROUP BY sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department
        ORDER BY sec.Department, sec.Semester, sec.Section_Name
    """
    rows = db.fetch_all(sql, tuple(params))
    return jsonify({"sections": rows}), 200


@section_bp.route("/<int:section_id>", methods=["GET"])
@login_required
def get_section(section_id):
    user = g.current_user
    if user["Role"] == "Student":
        student = db.fetch_one(
            "SELECT Section_ID FROM STUDENT WHERE Student_ID = %s",
            (user["Related_ID"],),
        )
        if not student or student["Section_ID"] != section_id:
            return jsonify({"error": "Access forbidden to another student's section."}), 403

    section = db.fetch_one(
        """
        SELECT sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department,
               COUNT(s.Student_ID) AS Student_Count
        FROM SECTION sec
        LEFT JOIN STUDENT s ON sec.Section_ID = s.Section_ID
        WHERE sec.Section_ID = %s
        GROUP BY sec.Section_ID, sec.Section_Name, sec.Semester, sec.Department
        """,
        (section_id,),
    )
    if not section:
        return jsonify({"error": "Section not found."}), 404
    return jsonify({"section": section}), 200


@section_bp.route("", methods=["POST"])
@role_required("Admin")
def create_section():
    data = request.get_json(silent=True) or {}
    err = require_non_empty(data, ["Section_Name", "Semester", "Department"])
    if err:
        return jsonify({"error": err}), 400

    section_name = clean_str(data.get("Section_Name"), 30)
    department = clean_str(data.get("Department"), 50)
    semester, sem_err = parse_int(data.get("Semester"), "Semester", 1, 8)
    if sem_err:
        return jsonify({"error": sem_err}), 400

    try:
        res = db.execute_write(
            """
            INSERT INTO SECTION (Section_Name, Semester, Department)
            VALUES (%s, %s, %s)
            """,
            (section_name, semester, department),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify(
                {"error": "A section with the same name, semester, and department already exists."}
            ), 409
        return jsonify({"error": f"Database error: {exc.msg}"}), 400

    created = db.fetch_one(
        "SELECT * FROM SECTION WHERE Section_ID = %s", (res["lastrowid"],)
    )
    return jsonify({"message": "Section created successfully.", "section": created}), 201


@section_bp.route("/<int:section_id>", methods=["PUT"])
@role_required("Admin")
def update_section(section_id):
    existing = db.fetch_one(
        "SELECT * FROM SECTION WHERE Section_ID = %s", (section_id,)
    )
    if not existing:
        return jsonify({"error": "Section not found."}), 404

    data = request.get_json(silent=True) or {}
    err = require_non_empty(data, ["Section_Name", "Semester", "Department"])
    if err:
        return jsonify({"error": err}), 400

    section_name = clean_str(data.get("Section_Name"), 30)
    department = clean_str(data.get("Department"), 50)
    semester, sem_err = parse_int(data.get("Semester"), "Semester", 1, 8)
    if sem_err:
        return jsonify({"error": sem_err}), 400

    try:
        db.execute_write(
            """
            UPDATE SECTION
            SET Section_Name = %s, Semester = %s, Department = %s
            WHERE Section_ID = %s
            """,
            (section_name, semester, department, section_id),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1062:
            return jsonify(
                {"error": "Duplicate section name, semester, and department combination."}
            ), 409
        return jsonify({"error": f"Database error: {exc.msg}"}), 400

    updated = db.fetch_one(
        "SELECT * FROM SECTION WHERE Section_ID = %s", (section_id,)
    )
    return jsonify({"message": "Section updated successfully.", "section": updated}), 200


@section_bp.route("/<int:section_id>", methods=["DELETE"])
@role_required("Admin")
def delete_section(section_id):
    existing = db.fetch_one(
        "SELECT * FROM SECTION WHERE Section_ID = %s", (section_id,)
    )
    if not existing:
        return jsonify({"error": "Section not found."}), 404

    try:
        db.execute_write(
            "DELETE FROM SECTION WHERE Section_ID = %s",
            (section_id,),
            app_user=g.current_user["Username"],
        )
    except MySQLError as exc:
        if exc.errno == 1451:
            return jsonify(
                {
                    "error": (
                        "Cannot delete this section because students are currently "
                        "assigned to it (FOREIGN KEY restriction)."
                    )
                }
            ), 409
        return jsonify({"error": f"Database error: {exc.msg}"}), 400

    return jsonify({"message": "Section deleted successfully."}), 200
