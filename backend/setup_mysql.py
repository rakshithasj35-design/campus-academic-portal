"""Automated local MySQL setup, .env generator, SQL runner, and verifier.

Run this script from your local terminal:
    python backend/setup_mysql.py

It prompts securely (hidden input) for your MySQL `root` password, never prints
or stores the root password, creates the scoped `dbms_app_user` with a freshly
generated strong password, writes `backend/.env`, runs all 13 SQL scripts in
order, and verifies tables, constraints, triggers, procedures, and cursor.
"""

import getpass
import os
import secrets
import shutil
import string
import subprocess
import sys
import mysql.connector

MYSQL_BIN = shutil.which("mysql") or r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(BACKEND_DIR, ".."))
SQL_DIR = os.path.join(PROJECT_DIR, "sql")
ENV_PATH = os.path.join(BACKEND_DIR, ".env")

DB_HOST = "127.0.0.1"
DB_PORT = 3306
DB_NAME = "student_attendance_management"
APP_USER = "dbms_app_user"

SQL_FILES = [
    "01_create_database.sql",
    "02_create_tables.sql",
    "03_insert_sample_data.sql",
    "04_constraints.sql",
    "05_basic_queries.sql",
    "06_join_queries.sql",
    "07_subqueries.sql",
    "08_aggregate_queries.sql",
    "09_indexes_and_explain.sql",
    "10_triggers.sql",
    "11_stored_procedures.sql",
    "12_cursors.sql",
    "13_transactions.sql",
]


def generate_strong_password(length=24):
    """Generate a strong random password safe for .env and MySQL."""
    alphabet = string.ascii_letters + string.digits + "!@#%^&*-_+="
    # Ensure at least one upper, lower, digit, symbol
    chars = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice("!@#%^&*-_+="),
    ]
    chars.extend(secrets.choice(alphabet) for _ in range(length - 4))
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def write_env_file(app_password):
    """Write backend/.env with secure generated SECRET_KEY and DB credentials."""
    secret_key = secrets.token_hex(32)
    content = (
        "# Auto-generated local environment configuration (excluded from Git)\n"
        "FLASK_ENV=development\n"
        "FLASK_DEBUG=1\n"
        "FLASK_PORT=5000\n"
        f"SECRET_KEY={secret_key}\n"
        "FRONTEND_ORIGIN=http://localhost:5173\n\n"
        f"DB_HOST={DB_HOST}\n"
        f"DB_PORT={DB_PORT}\n"
        f"DB_USER={APP_USER}\n"
        f"DB_PASSWORD={app_password}\n"
        f"DB_NAME={DB_NAME}\n\n"
        "ALLOW_STUDENT_REGISTRATION=true\n"
    )
    with open(ENV_PATH, "w", encoding="utf-8") as fh:
        fh.write(content)
    print(f"[OK] Created {ENV_PATH} (credentials are not printed).")


def setup_database_and_user(root_password, app_password):
    """Create database and scoped dbms_app_user using root credentials."""
    conn = mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user="root",
        password=root_password,
    )
    cur = conn.cursor()
    try:
        cur.execute("SHOW DATABASES LIKE %s", (DB_NAME,))
        exists = cur.fetchone() is not None
        if exists:
            cur.execute(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = %s",
                (DB_NAME,),
            )
            table_count = cur.fetchone()[0]
            if table_count > 0:
                ans = input(
                    f"Database '{DB_NAME}' already exists with {table_count} tables. "
                    "Continue and seed project tables? [y/N]: "
                ).strip().lower()
                if ans != "y":
                    print("Aborted safely without modifying existing database.")
                    sys.exit(0)

        cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )

        for host in ("localhost", "127.0.0.1"):
            cur.execute(
                f"CREATE USER IF NOT EXISTS '{APP_USER}'@'{host}' IDENTIFIED BY %s",
                (app_password,),
            )
            cur.execute(
                f"ALTER USER '{APP_USER}'@'{host}' IDENTIFIED BY %s",
                (app_password,),
            )
            cur.execute(
                f"GRANT ALL PRIVILEGES ON `{DB_NAME}`.* TO '{APP_USER}'@'{host}'"
            )

        cur.execute("SET GLOBAL log_bin_trust_function_creators = 1")
        cur.execute("FLUSH PRIVILEGES")
        conn.commit()
        print(
            f"[OK] Created database '{DB_NAME}' and configured scoped user '{APP_USER}'."
        )
    finally:
        cur.close()
        conn.close()


def test_app_user_connection(app_password):
    """Verify connection as dbms_app_user."""
    conn = mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=APP_USER,
        password=app_password,
        database=DB_NAME,
    )
    cur = conn.cursor()
    cur.execute("SELECT VERSION(), CURRENT_USER(), DATABASE()")
    ver, user, db = cur.fetchone()
    cur.close()
    conn.close()
    print(f"[OK] Connected as {user} to '{db}' (MySQL {ver}).")


def run_all_sql_scripts(app_password):
    """Execute SQL scripts 01..13 in order via mysql CLI and check errors."""
    env = os.environ.copy()
    env["MYSQL_PWD"] = app_password

    for idx, filename in enumerate(SQL_FILES, start=1):
        path = os.path.join(SQL_DIR, filename)
        with open(path, "r", encoding="utf-8") as fh:
            sql_text = fh.read()

        proc = subprocess.run(
            [
                MYSQL_BIN,
                f"--host={DB_HOST}",
                f"--port={DB_PORT}",
                f"--user={APP_USER}",
                "--default-character-set=utf8mb4",
            ],
            input=sql_text,
            text=True,
            capture_output=True,
            env=env,
        )
        if proc.returncode != 0:
            # Allow idempotent re-runs on 09_indexes_and_explain.sql if index already exists
            if filename == "09_indexes_and_explain.sql" and "Duplicate key name" in proc.stderr:
                print(f"[OK] ({idx}/13) {filename} (indexes already present)")
                continue
            print(f"[FAIL] ({idx}/13) {filename} failed:")
            print(proc.stderr.strip())
            sys.exit(proc.returncode)
        print(f"[OK] ({idx}/13) {filename}")


def verify_database_objects(app_password):
    """Verify tables, constraints, triggers, stored procedures, and cursor."""
    conn = mysql.connector.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=APP_USER,
        password=app_password,
        database=DB_NAME,
    )
    cur = conn.cursor()
    try:
        cur.execute("SHOW TABLES")
        tables = [row[0] for row in cur.fetchall()]
        print(f"\n[VERIFY] Tables ({len(tables)}): {', '.join(tables)}")

        cur.execute(
            "SELECT CONSTRAINT_TYPE, COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS "
            "WHERE TABLE_SCHEMA = %s GROUP BY CONSTRAINT_TYPE ORDER BY CONSTRAINT_TYPE",
            (DB_NAME,),
        )
        constraints = cur.fetchall()
        print("[VERIFY] Constraints:", ", ".join(f"{t}={c}" for t, c in constraints))

        cur.execute("SHOW TRIGGERS")
        triggers = [row[0] for row in cur.fetchall()]
        print(f"[VERIFY] Triggers ({len(triggers)}): {', '.join(triggers)}")

        cur.execute(
            "SHOW PROCEDURE STATUS WHERE Db = %s",
            (DB_NAME,),
        )
        procs = [row[1] for row in cur.fetchall()]
        print(f"[VERIFY] Stored Procedures ({len(procs)}): {', '.join(procs)}")

        cur.callproc("sp_cursor_process_attendance_summary", (75.0,))
        cursor_rows = []
        for res in cur.stored_results():
            cursor_rows = res.fetchall()
        print(f"[VERIFY] Cursor procedure returned {len(cursor_rows)} attendance summary rows.")
    finally:
        cur.close()
        conn.close()


def main():
    print("=== Student Attendance & Internal Marks: Automated MySQL Setup ===")
    print(f"Target Server : {DB_HOST}:{DB_PORT}")
    print(f"Target DB     : {DB_NAME}")
    print(f"Scoped AppUser: {APP_USER}\n")

    root_password = getpass.getpass("Enter MySQL 'root' password (input hidden): ")
    if not root_password:
        print("ERROR: Root password cannot be empty.")
        sys.exit(1)

    app_password = generate_strong_password()

    try:
        setup_database_and_user(root_password, app_password)
    except mysql.connector.Error as err:
        print(f"[FAIL] Root connection/setup failed: {err}")
        sys.exit(1)
    finally:
        root_password = ""

    write_env_file(app_password)
    test_app_user_connection(app_password)

    print("\nExecuting 13 SQL scripts in order...")
    run_all_sql_scripts(app_password)
    verify_database_objects(app_password)

    print("\n=== Automated MySQL setup & verification completed successfully! ===")


if __name__ == "__main__":
    main()
