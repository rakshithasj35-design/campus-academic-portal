"""Verify MySQL connectivity using settings from backend/.env."""

import os
import sys
import mysql.connector
from config import Config


def main():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.exists(env_path):
        print("ERROR: backend/.env file not found.")
        print("Copy backend/.env.example to backend/.env and set your MySQL password.")
        sys.exit(1)

    print(f"Testing MySQL connection to {Config.DB_HOST}:{Config.DB_PORT} as '{Config.DB_USER}'...")
    try:
        conn = mysql.connector.connect(
            host=Config.DB_HOST,
            port=Config.DB_PORT,
            user=Config.DB_USER,
            password=Config.DB_PASSWORD,
        )
        cur = conn.cursor()
        cur.execute("SELECT VERSION(), CURRENT_USER()")
        version, current_user = cur.fetchone()
        print(f"Connected successfully! MySQL Version: {version} | User: {current_user}")

        cur.execute("SHOW DATABASES LIKE %s", (Config.DB_NAME,))
        db_row = cur.fetchone()
        if db_row:
            print(f"Database '{Config.DB_NAME}' exists.")
            cur.execute(f"USE `{Config.DB_NAME}`")
            cur.execute("SHOW TABLES")
            tables = [row[0] for row in cur.fetchall()]
            print(f"Tables found ({len(tables)}): {', '.join(tables) if tables else 'None yet'}")
        else:
            print(f"Database '{Config.DB_NAME}' does not exist yet (run sql/01_create_database.sql).")

        cur.close()
        conn.close()
    except mysql.connector.Error as err:
        print(f"MySQL Connection FAILED: {err}")
        sys.exit(1)


if __name__ == "__main__":
    main()
