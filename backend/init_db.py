"""Execute all project SQL scripts (01 through 13) using credentials in backend/.env."""

import os
import subprocess
import sys
from config import Config

SQL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sql"))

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


def main():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.exists(env_path):
        print("ERROR: backend/.env not found. Copy backend/.env.example to backend/.env first.")
        sys.exit(1)

    env = os.environ.copy()
    env["MYSQL_PWD"] = Config.DB_PASSWORD

    for filename in SQL_FILES:
        file_path = os.path.join(SQL_DIR, filename)
        print(f"Running {filename}...", end=" ")
        with open(file_path, "r", encoding="utf-8") as fh:
            sql_text = fh.read()

        proc = subprocess.run(
            [
                "mysql",
                f"--host={Config.DB_HOST}",
                f"--port={Config.DB_PORT}",
                f"--user={Config.DB_USER}",
                "--default-character-set=utf8mb4",
            ],
            input=sql_text,
            text=True,
            capture_output=True,
            env=env,
        )
        if proc.returncode != 0:
            print("FAILED")
            print(proc.stderr)
            sys.exit(proc.returncode)
        print("OK")

    print("\nAll 13 SQL scripts executed successfully!")


if __name__ == "__main__":
    main()
