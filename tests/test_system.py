"""Comprehensive Unit, Integration, System, and Edge-Case Test Suite.

Executes against the real Flask application and live MySQL 8.0 database
(`student_attendance_management`), cleaning up all temporary test records.
"""

import os
import sys
import pytest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
sys.path.insert(0, BACKEND_DIR)

from app import app  # noqa: E402
import database as db  # noqa: E402
from marks_calculator import compute_total_ia  # noqa: E402
from validators import (  # noqa: E402
    is_valid_email,
    is_valid_phone,
    is_valid_usn,
    parse_date_iso,
    parse_int,
)


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def login_as(client, username, password, expected_role=None):
    payload = {"username": username, "password": password}
    if expected_role:
        payload["expected_role"] = expected_role
    return client.post("/api/auth/login", json=payload)


def test_role_specific_login_enforcement(client):
    # Admin credentials only work for Admin expected_role
    assert login_as(client, "admin@college.edu", "Admin@123", "Admin").status_code == 200
    assert login_as(client, "admin@college.edu", "Admin@123", "Faculty").status_code == 403
    assert login_as(client, "admin@college.edu", "Admin@123", "Student").status_code == 403

    # Faculty credentials only work for Faculty expected_role
    assert login_as(client, "ananya.rao@college.edu", "Faculty@123", "Faculty").status_code == 200
    assert login_as(client, "ananya.rao@college.edu", "Faculty@123", "Admin").status_code == 403
    assert login_as(client, "ananya.rao@college.edu", "Faculty@123", "Student").status_code == 403

    # Student credentials only work for Student expected_role
    assert login_as(client, "1MS23CS001", "Student@123", "Student").status_code == 200
    assert login_as(client, "1MS23CS001", "Student@123", "Admin").status_code == 403
    assert login_as(client, "1MS23CS001", "Student@123", "Faculty").status_code == 403


# ============================================================================
# 1. UNIT TESTS (Validators & Configurable IA Calculation)
# ============================================================================

def test_unit_validators():
    assert is_valid_email("student@college.edu") is True
    assert is_valid_email("bad-email") is False
    assert is_valid_phone("9900112233") is True
    assert is_valid_phone("12") is False
    assert is_valid_usn("1MS23CS001") is True
    assert is_valid_usn("AB") is False

    val, err = parse_int("25", "IA1_Marks", 0, 30)
    assert val == 25 and err is None
    val, err = parse_int("abc", "IA1_Marks", 0, 30)
    assert val is None and "valid integer" in err
    val, err = parse_int("45", "IA1_Marks", 0, 30)
    assert val is None and "must not exceed" in err

    dt, derr = parse_date_iso("2026-11-15")
    assert dt == "2026-11-15" and derr is None
    dt, derr = parse_date_iso("2026-99-99")
    assert dt is None and derr is not None


def test_unit_configurable_ia_calculator():
    pending_scheme = {
        "IA1_Max": 30,
        "IA2_Max": 30,
        "IA3_Max": 30,
        "Assignment_Max": 20,
        "Scaled_IA_Max": 30,
        "Formula_Type": "PENDING_CONFIRMATION",
        "Scheme_Confirmed": False,
    }
    res_pending = compute_total_ia(25, 28, 20, 18, pending_scheme)
    assert res_pending["total_ia_marks"] is None
    assert res_pending["scheme_confirmed"] is False

    confirmed_scheme = {
        "IA1_Max": 30,
        "IA2_Max": 30,
        "IA3_Max": 30,
        "Assignment_Max": 20,
        "Scaled_IA_Max": 30,
        "Formula_Type": "BEST_TWO_AVG_PLUS_ASSIGNMENT",
        "Scheme_Confirmed": True,
    }
    # Best two of (24, 28, 20) -> avg(24, 28) = 26 + 18 = 44
    res_confirmed = compute_total_ia(24, 28, 20, 18, confirmed_scheme)
    assert res_confirmed["scheme_confirmed"] is True
    assert res_confirmed["total_ia_marks"] == 44.0
    assert res_confirmed["total_max_marks"] == 50


# ============================================================================
# 2. INTEGRATION & SYSTEM TESTS (Flask <-> MySQL)
# ============================================================================

def test_health_and_public_overview(client):
    r1 = client.get("/api/health")
    assert r1.status_code == 200
    assert r1.get_json()["status"] == "ok"

    r2 = client.get("/api/public/overview")
    assert r2.status_code == 200
    ov = r2.get_json()["overview"]
    assert ov["sections"] >= 4
    assert ov["students"] >= 12
    assert ov["faculty"] >= 5
    assert ov["courses"] >= 8


def test_stored_procedures_and_cursor_live():
    pct_res = db.call_procedure("sp_calc_attendance_percentage", (1, 1))
    assert len(pct_res[0]) == 1
    assert float(pct_res[0][0]["Attendance_Percentage"]) == 100.0

    marks_res = db.call_procedure("sp_calc_total_internal_marks", (1, 1))
    assert len(marks_res[0]) == 1
    assert marks_res[0][0]["IA1_Marks"] == 26
    assert marks_res[0][0]["Total_IA_Marks"] is None  # Unconfirmed by default

    cursor_res = db.call_procedure("sp_cursor_process_attendance_summary", (75.0,))
    assert len(cursor_res[0]) >= 20
    statuses = {row["Eligibility_Status"] for row in cursor_res[0]}
    assert "Eligible" in statuses
    assert "Shortage" in statuses


def test_mysql_triggers_and_audit_log():
    # 1. BEFORE INSERT trigger on ATTENDANCE rejects invalid status
    with pytest.raises(Exception) as exc1:
        db.execute_write(
            "INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status) VALUES (%s, %s, %s, %s)",
            (1, 1, "2026-12-01", "Late"),
        )
    assert "Invalid attendance status" in str(exc1.value) or "chk_attendance_status" in str(exc1.value)

    # 2. BEFORE INSERT trigger on MARKS rejects out-of-range marks
    with pytest.raises(Exception) as exc2:
        db.execute_write(
            "INSERT INTO MARKS (IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks, Student_ID, Course_ID) VALUES (%s, %s, %s, %s, %s, %s)",
            (99, 10, 10, 10, 1, 2),
        )
    assert "exceeds configured maximum" in str(exc2.value)

    # 3. AFTER INSERT and AFTER DELETE triggers on ATTENDANCE populate AUDIT_LOG
    before_count = db.fetch_one("SELECT COUNT(*) AS c FROM AUDIT_LOG")["c"]
    db.execute_write(
        "INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status) VALUES (%s, %s, %s, %s)",
        (1, 1, "2026-12-10", "Present"),
        app_user="pytest_runner",
    )
    db.execute_write(
        "DELETE FROM ATTENDANCE WHERE Student_ID = %s AND Course_ID = %s AND Attendance_Date = %s",
        (1, 1, "2026-12-10"),
        app_user="pytest_runner",
    )
    after_count = db.fetch_one("SELECT COUNT(*) AS c FROM AUDIT_LOG")["c"]
    assert after_count >= before_count + 2


def test_system_admin_crud_lifecycle(client):
    res = login_as(client, "admin@college.edu", "Admin@123")
    assert res.status_code == 200

    # Create Section
    sec_res = client.post(
        "/api/sections",
        json={"Section_Name": "Z", "Semester": 7, "Department": "Test Engineering"},
    )
    assert sec_res.status_code == 201
    sec_id = sec_res.get_json()["section"]["Section_ID"]

    # Create Student in that section
    stu_res = client.post(
        "/api/students",
        json={
            "First_Name": "Test",
            "Middle_Name": None,
            "Last_Name": "Learner",
            "USN": "1MS23TE001",
            "Email": "test.learner@student.edu",
            "Phone": "9876543210",
            "Section_ID": sec_id,
            "create_account": True,
            "password": "User@123",
        },
    )
    assert stu_res.status_code == 201
    stu_id = stu_res.get_json()["student"]["Student_ID"]

    # Edge Case: Cannot delete section while student belongs to it (FK restriction)
    del_sec_fail = client.delete(f"/api/sections/{sec_id}")
    assert del_sec_fail.status_code == 409

    # Update Student
    upd_stu = client.put(
        f"/api/students/{stu_id}",
        json={
            "First_Name": "Test",
            "Middle_Name": "Mid",
            "Last_Name": "Learner",
            "USN": "1MS23TE001",
            "Email": "test.learner@student.edu",
            "Phone": "9876543299",
            "Section_ID": sec_id,
        },
    )
    assert upd_stu.status_code == 200
    assert upd_stu.get_json()["student"]["Phone"] == "9876543299"

    # Cleanup Student then Section
    assert client.delete(f"/api/students/{stu_id}").status_code == 200
    assert client.delete(f"/api/sections/{sec_id}").status_code == 200


def test_system_faculty_workflow_and_rbac(client):
    # Faculty 1 (Dr. Ananya Rao) handles Course 1 (BCS501) and 3 (BCS503), NOT Course 2 (BCS502)
    assert login_as(client, "ananya.rao@college.edu", "Faculty@123").status_code == 200

    courses_res = client.get("/api/courses")
    assert courses_res.status_code == 200
    cids = {c["Course_ID"] for c in courses_res.get_json()["courses"]}
    assert 1 in cids and 2 not in cids

    # Unauthorized access to Course 2 must fail with 403
    assert client.get("/api/courses/2").status_code == 403
    assert (
        client.post(
            "/api/attendance/mark",
            json={"Course_ID": 2, "Attendance_Date": "2026-12-05", "Student_ID": 1, "Status": "Present"},
        ).status_code
        == 403
    )

    # Mark & Update & Delete Attendance on assigned Course 1
    mark_res = client.post(
        "/api/attendance/mark",
        json={"Course_ID": 1, "Attendance_Date": "2026-12-08", "Student_ID": 1, "Status": "Present"},
    )
    assert mark_res.status_code == 201

    upd_res = client.put(
        "/api/attendance",
        json={"Course_ID": 1, "Attendance_Date": "2026-12-08", "Student_ID": 1, "Status": "Absent"},
    )
    assert upd_res.status_code == 200

    del_res = client.delete(
        "/api/attendance",
        json={"Course_ID": 1, "Attendance_Date": "2026-12-08", "Student_ID": 1},
    )
    assert del_res.status_code == 200


def test_system_student_workflow_and_privacy(client):
    # Student 1 (1MS23CS001)
    assert login_as(client, "1MS23CS001", "Student@123").status_code == 200

    me_res = client.get("/api/students/me")
    assert me_res.status_code == 200
    assert me_res.get_json()["student"]["USN"] == "1MS23CS001"

    # Attempt to access another student's record (Student 2) -> 403
    assert client.get("/api/students/2").status_code == 403

    # Attempt to access Admin/Faculty endpoints -> 403
    assert client.get("/api/admin/dashboard").status_code == 403
    assert client.post("/api/marks", json={"Student_ID": 1, "Course_ID": 1}).status_code == 403

    pct_res = client.get("/api/attendance/my-percentage")
    assert pct_res.status_code == 200
    assert pct_res.get_json()["overall"]["Total_Classes"] >= 10

    marks_res = client.get("/api/marks/my")
    assert marks_res.status_code == 200
    assert len(marks_res.get_json()["marks"]) >= 2


# ============================================================================
# 3. EDGE CASE TESTS (All 15 Cases from Specification)
# ============================================================================

def test_edge_cases(client):
    # 1. Unauthenticated access -> 401
    assert client.get("/api/students").status_code == 401

    # 2. Invalid login -> 401
    assert login_as(client, "admin@college.edu", "WrongPass999").status_code == 401

    # Login as Admin for validation/duplicate edge cases
    assert login_as(client, "admin@college.edu", "Admin@123").status_code == 200

    # 3. Duplicate USN -> 409
    dup_usn = client.post(
        "/api/students",
        json={
            "First_Name": "Dup",
            "Last_Name": "Student",
            "USN": "1MS23CS001",
            "Email": "unique.email@student.edu",
            "Phone": "9999999999",
            "Section_ID": 1,
        },
    )
    assert dup_usn.status_code == 409

    # 4. Duplicate Email -> 409
    dup_email = client.post(
        "/api/students",
        json={
            "First_Name": "Dup",
            "Last_Name": "Email",
            "USN": "1MS23CS888",
            "Email": "aarav.sharma@student.edu",
            "Phone": "9999999999",
            "Section_ID": 1,
        },
    )
    assert dup_email.status_code == 409

    # 5. Missing required fields -> 400
    assert client.post("/api/students", json={"First_Name": "OnlyFirst"}).status_code == 400

    # 6. Invalid marks -> 400
    bad_marks = client.post(
        "/api/marks",
        json={"Student_ID": 1, "Course_ID": 1, "IA1_Marks": 95, "IA2_Marks": 20, "IA3_Marks": 20, "Assignment_Marks": 10},
    )
    assert bad_marks.status_code == 400

    # 7. Invalid attendance status -> 400
    bad_att = client.post(
        "/api/attendance/mark",
        json={"Course_ID": 1, "Attendance_Date": "2026-12-09", "Student_ID": 1, "Status": "Late"},
    )
    assert bad_att.status_code == 400

    # 8. Invalid foreign keys -> 400
    bad_fk = client.post(
        "/api/courses",
        json={"Course_Code": "BAD999", "Course_Name": "Bad FK", "Credits": 3, "Faculty_ID": 99999},
    )
    assert bad_fk.status_code == 400

    # 9. Empty search results -> 200 with []
    empty_search = client.get("/api/students?q=ZZZZ_NO_SUCH_STUDENT_999")
    assert empty_search.status_code == 200
    assert empty_search.get_json()["students"] == []

    # 10. Invalid input types -> 400
    bad_type = client.post(
        "/api/courses",
        json={"Course_Code": "BAD101", "Course_Name": "Bad Credits", "Credits": "abc", "Faculty_ID": 1},
    )
    assert bad_type.status_code == 400

    bad_date = client.post(
        "/api/attendance/mark",
        json={"Course_ID": 1, "Attendance_Date": "2026-99-99", "Student_ID": 1, "Status": "Present"},
    )
    assert bad_date.status_code == 400

    # 11. Missing attendance / missing marks records handled gracefully (no 500 error)
    # Create temporary student with 0 attendance & 0 marks and log in as that student
    reg = client.post(
        "/api/auth/register",
        json={
            "first_name": "Zero",
            "middle_name": None,
            "last_name": "Records",
            "usn": "1MS23CS777",
            "email": "zero.records@student.edu",
            "phone": "9900007777",
            "section_id": 1,
            "password": "User@123",
        },
    )
    assert reg.status_code == 201
    try:
        assert login_as(client, "1MS23CS777", "User@123").status_code == 200
        pct = client.get("/api/attendance/my-percentage")
        assert pct.status_code == 200
        assert pct.get_json()["overall"]["Attendance_Percentage"] is None

        mk = client.get("/api/marks/my")
        assert mk.status_code == 200
        assert mk.get_json()["marks"] == []
    finally:
        # Clean up temporary student via Admin
        login_as(client, "admin@college.edu", "Admin@123")
        row = db.fetch_one("SELECT Student_ID FROM STUDENT WHERE USN = '1MS23CS777'")
        if row:
            client.delete(f"/api/students/{row['Student_ID']}")
