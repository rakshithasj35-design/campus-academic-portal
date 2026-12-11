# Student Attendance and Internal Marks Management System

A full-stack academic DBMS mini-project built with **React.js (Vite + React Router)**, **Python Flask REST API**, and **MySQL 8.0**. It faithfully preserves the six original ER entities (`SECTION`, `STUDENT`, weak entity `ATTENDANCE`, `MARKS`, `COURSE`, `FACULTY`) alongside `USERS`, `AUDIT_LOG`, and `IA_SCHEME_CONFIG`.

## Project Structure

- `sql/` — MySQL Workbench-compatible SQL scripts (`00_create_dev_user.sql` and `01_create_database.sql` through `13_transactions.sql`)
- `backend/` — Flask REST API (`app.py`, `config.py`, `database.py`, `middleware.py`, `marks_calculator.py`, `validators.py`, and 9 route Blueprints)
- `frontend/` — Multi-page React.js application with 59 dedicated URL routes across Public, Admin, Faculty, and Student portals
- `docs/` — Normalization walkthrough (`01_normalization.md`), SVG system/database diagrams (`docs/diagrams/`), and full 8-chapter report (`PROJECT_REPORT.md`)
- `tests/` — Automated unit, integration, system, and edge-case test suite (`test_system.py`)

## Quick Start

1. **Database Setup (One-Time)**:
   Run `python backend/setup_mysql.py` in PowerShell to configure `dbms_app_user`, generate `backend/.env`, run SQL scripts `01`–`13`, and verify all database objects.
2. **Start Flask Backend**:
   ```powershell
   python backend/app.py
   ```
3. **Start React Frontend**:
   ```powershell
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
4. **Run Automated Test Suite**:
   ```powershell
   python -m pytest -v tests/test_system.py
   ```

## Demonstration Accounts (Sample Data)
- **Admin**: `admin@college.edu` / `Admin@123`
- **Faculty**: `ananya.rao@college.edu` / `Faculty@123`
- **Student**: `1MS23CS001` / `Student@123`
