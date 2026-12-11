"""Verify database tables, row counts, constraints, triggers, procedures, and cursor."""

import database as db


def main():
    tables = [
        "section",
        "faculty",
        "course",
        "student",
        "attendance",
        "marks",
        "users",
        "audit_log",
        "ia_scheme_config",
    ]
    counts = {t: db.fetch_one(f"SELECT COUNT(*) AS c FROM `{t}`")["c"] for t in tables}
    print("ROW COUNTS:", counts)

    triggers = [r["Trigger"] for r in db.fetch_all("SHOW TRIGGERS")]
    print(f"TRIGGERS ({len(triggers)}):", triggers)

    procs = [
        r["Name"]
        for r in db.fetch_all(
            "SHOW PROCEDURE STATUS WHERE Db = 'student_attendance_management'"
        )
    ]
    print(f"PROCEDURES ({len(procs)}):", procs)

    constraints = db.fetch_all(
        "SELECT CONSTRAINT_TYPE, COUNT(*) AS cnt "
        "FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS "
        "WHERE TABLE_SCHEMA = 'student_attendance_management' "
        "GROUP BY CONSTRAINT_TYPE ORDER BY CONSTRAINT_TYPE"
    )
    print("CONSTRAINTS:", {r["CONSTRAINT_TYPE"]: r["cnt"] for r in constraints})

    cursor_res = db.call_procedure("sp_cursor_process_attendance_summary", (75.0,))
    print("CURSOR SUMMARY ROWS:", len(cursor_res[0]) if cursor_res else 0)


if __name__ == "__main__":
    main()
