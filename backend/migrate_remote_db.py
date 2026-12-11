"""Migrate the project SQL schema, seed data, indexes, triggers, and procedures
to a remote/cloud MySQL 8.0 database WITHOUT modifying your local MySQL server.

Usage:
    Set environment variables (or enter interactively when prompted):
      REMOTE_DB_HOST, REMOTE_DB_PORT, REMOTE_DB_USER, REMOTE_DB_PASSWORD,
      REMOTE_DB_NAME (defaults to student_attendance_management),
      optional REMOTE_DB_SSL_CA (path to Aiven ca.pem)
    Then run:
      python backend/migrate_remote_db.py
"""

import getpass
import os
import re
import sys
import mysql.connector

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SQL_DIR = os.path.join(PROJECT_DIR, "sql")

MIGRATION_FILES = [
    "02_create_tables.sql",
    "03_insert_sample_data.sql",
    "09_indexes_and_explain.sql",
    "10_triggers.sql",
    "11_stored_procedures.sql",
    "12_cursors.sql",
]


def parse_sql_statements(sql_text):
    """Split MySQL script supporting DELIMITER changes into executable statements."""
    delimiter = ";"
    statements = []
    buffer = []

    for raw_line in sql_text.splitlines():
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("--"):
            continue

        m = re.match(r"^DELIMITER\s+(\S+)$", stripped, re.IGNORECASE)
        if m:
            if buffer:
                stmt = "\n".join(buffer).strip()
                if stmt:
                    statements.append(stmt)
                buffer = []
            delimiter = m.group(1)
            continue

        buffer.append(raw_line)
        joined = "\n".join(buffer).rstrip()
        if joined.endswith(delimiter):
            stmt = joined[: -len(delimiter)].strip()
            if stmt:
                statements.append(stmt)
            buffer = []

    if buffer:
        stmt = "\n".join(buffer).strip()
        if stmt:
            statements.append(stmt)
    return statements


def main():
    print("=== Remote Cloud MySQL Migration Tool ===")
    host = os.environ.get("REMOTE_DB_HOST") or input("Remote MySQL Host: ").strip()
    port = int(os.environ.get("REMOTE_DB_PORT") or input("Remote MySQL Port (e.g., 3306 or Aiven port): ").strip())
    user = os.environ.get("REMOTE_DB_USER") or input("Remote MySQL User (e.g., avnadmin): ").strip()
    password = os.environ.get("REMOTE_DB_PASSWORD") or getpass.getpass("Remote MySQL Password (hidden): ")
    db_name = os.environ.get("REMOTE_DB_NAME") or (
        input("Target Database Name [student_attendance_management]: ").strip()
        or "student_attendance_management"
    )
    ssl_ca = os.environ.get("REMOTE_DB_SSL_CA") or input("Optional SSL CA .pem path (Enter to skip): ").strip()

    if host in ("127.0.0.1", "localhost"):
        print("ERROR: Refusing to run remote migration against localhost/127.0.0.1 so local DB stays untouched.")
        sys.exit(1)

    connect_kwargs = {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "charset": "utf8mb4",
        "use_unicode": True,
    }
    if ssl_ca:
        connect_kwargs["ssl_ca"] = ssl_ca
        connect_kwargs["ssl_verify_cert"] = True

    conn = mysql.connector.connect(**connect_kwargs)
    cur = conn.cursor()
    try:
        cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        cur.execute(f"USE `{db_name}`")
        conn.commit()
        print(f"[OK] Connected to {host}:{port} and selected `{db_name}`.")

        for fname in MIGRATION_FILES:
            path = os.path.join(SQL_DIR, fname)
            with open(path, "r", encoding="utf-8") as fh:
                raw = fh.read()

            # Rewrite `USE student_attendance_management;` to target DB name safely
            raw = re.sub(
                r"USE\s+student_attendance_management\s*;",
                f"USE `{db_name}`;",
                raw,
                flags=re.IGNORECASE,
            )
            stmts = parse_sql_statements(raw)
            print(f"Executing {fname} ({len(stmts)} statements)...", end=" ")
            for stmt in stmts:
                # Skip EXPLAIN/SHOW/SELECT preview statements inside migration scripts
                upper = stmt.lstrip().upper()
                if upper.startswith(("EXPLAIN ", "SHOW ", "SELECT ")):
                    continue
                try:
                    cur.execute(stmt)
                    while cur.nextset():
                        pass
                except mysql.connector.Error as err:
                    if fname == "09_indexes_and_explain.sql" and err.errno == 1061:
                        continue
                    raise
            conn.commit()
            print("OK")

        cur.execute("SHOW TABLES")
        tables = [r[0] for r in cur.fetchall()]
        cur.execute("SHOW TRIGGERS")
        triggers = [r[0] for r in cur.fetchall()]
        cur.execute("SHOW PROCEDURE STATUS WHERE Db = %s", (db_name,))
        procs = [r[1] for r in cur.fetchall()]
        print(f"\n[VERIFIED] Tables ({len(tables)}): {', '.join(tables)}")
        print(f"[VERIFIED] Triggers ({len(triggers)}): {', '.join(triggers)}")
        print(f"[VERIFIED] Stored Procedures ({len(procs)}): {', '.join(procs)}")
    finally:
        cur.close()
        conn.close()


if __name__ == "__main__":
    main()
