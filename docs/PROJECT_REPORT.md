# PROJECT REPORT
## Student Attendance and Internal Marks Management System

---

## CHAPTER 1: INTRODUCTION

### 1.1 Overview
A **Database Management System (DBMS)** is specialized software that enables structured creation, storage, retrieval, integrity enforcement, concurrency control, and auditing of persistent data. In higher education institutions, accurate and timely management of academic records—specifically daily student attendance and internal assessment (IA) marks—is fundamental to transparent evaluation and semester examination eligibility.

The **Student Attendance and Internal Marks Management System** is a full-stack three-tier web application engineered using **React.js** (presentation layer), **Python Flask REST API** (application layer), and **MySQL 8.0** (data layer). It models six core academic entities (`SECTION`, `STUDENT`, `ATTENDANCE`, `MARKS`, `COURSE`, and `FACULTY`) faithfully derived from the Chen Entity-Relationship (ER) diagram and relational schema, complemented by separated technical tables (`USERS`, `AUDIT_LOG`, and `IA_SCHEME_CONFIG`) for secure authentication, trigger-based auditing, and configurable IA grading rules.

The system provides dedicated multi-page web portals for **Admin**, **Faculty**, and **Student** roles. Administrators manage sections, students, faculty, courses, user accounts, and IA scheme configuration. Faculty members record and update daily attendance and IA/assignment marks strictly for their assigned courses. Students monitor their personal profiles, enrolled courses, day-by-day attendance logs, calculated attendance percentages, individual assessment components, and consolidated academic performance reports.

### 1.2 Motivation
Traditional paper registers and disconnected spreadsheets create serious operational and academic challenges:
- **Data Redundancy and Inconsistency**: Student and faculty details are duplicated across multiple department spreadsheets, causing mismatched email IDs, phone numbers, and section mappings.
- **Manual Calculation Errors**: Computing attendance percentages across dozens of sessions and tracking multiple internal assessment components by hand is error-prone and time-consuming.
- **Delayed Shortage Detection**: Identifying students falling below minimum attendance thresholds (such as 75%) often happens too late in the semester for corrective counseling.
- **Lack of Role-Based Security**: Shared spreadsheets expose private academic marks and attendance records without proper authentication, authorization, or audit trails.
- **Fragile Integrity Enforcement**: Spreadsheets do not enforce foreign keys, unique USN constraints, or valid score ranges, allowing invalid or orphaned records to enter reports.

### 1.3 Problem Statement
Academic departments require a centralized, normalized, and role-secured system to track student section assignments, faculty-course allocations, session-wise attendance, and multi-component internal assessment marks without storing redundant derived values. When records are scattered across manual registers or static files, faculty spend excessive time aggregating figures, administrators lack real-time visibility into attendance shortages or unauthorized modifications, and students cannot inspect their live academic standing transparently.

Therefore, the problem addressed by this project is to design and implement a normalized (3NF) MySQL-backed web application that enforces domain integrity at both the database and API layers, computes derived metrics (`Attendance_Percentage` and configurable `Total_IA_Marks`) dynamically, tracks modifications via triggers in an audit log, and exposes every major academic operation through dedicated, role-protected web pages.

### 1.4 Objectives
1. **ER Modeling**: Preserve the six original academic entities (`SECTION`, `STUDENT`, `ATTENDANCE`, `MARKS`, `COURSE`, `FACULTY`), including composite attribute `Student_Name`, weak entity `ATTENDANCE`, derived attributes, and total/partial participation constraints.
2. **Relational Schema Mapping**: Map the ER model accurately into relational tables with primary keys, composite primary keys, and foreign keys.
3. **3NF Normalization**: Eliminate repeating groups, partial dependencies, and transitive dependencies up to Third Normal Form (3NF).
4. **MySQL Constraints**: Enforce `PRIMARY KEY`, `FOREIGN KEY` (`ON UPDATE CASCADE`, `ON DELETE RESTRICT/CASCADE`), `UNIQUE`, `NOT NULL`, `CHECK`, and `DEFAULT` constraints.
5. **SQL Queries & Optimization**: Implement and verify DDL/DML queries, `INNER/LEFT/RIGHT JOIN` queries, nested/correlated subqueries, aggregate queries (`COUNT`, `SUM`, `AVG`, `MAX`, `MIN`, `GROUP BY`, `HAVING`, `ORDER BY`), and secondary indexes verified with `EXPLAIN`.
6. **CRUD Functionality**: Provide real database-backed Create, Read, Update, and Delete operations across all core entities with foreign-key error handling.
7. **Secure Login & RBAC**: Implement Werkzeug password hashing, HTTP-only session cookies, and backend/frontend role-based authorization for Admin, Faculty, and Student roles.
8. **Attendance Management**: Enable faculty to mark and update daily attendance for assigned courses and compute real-time attendance percentages dynamically.
9. **Internal Marks Management**: Track `IA1_Marks`, `IA2_Marks`, `IA3_Marks`, and `Assignment_Marks` separately with configurable maximums and unfinalized total calculation until official scheme confirmation.
10. **Reporting & Advanced DBMS Features**: Deliver live attendance and marks reports alongside MySQL triggers, stored procedures, a cursor-based shortage processor, and ACID transactions (`START TRANSACTION`, `COMMIT`, `ROLLBACK`).

### 1.5 Scope and Limitations
**Scope**:
- Covers multi-page public, Admin, Faculty, and Student portals (59 distinct URL routes).
- Manages sections, students, faculty, courses, daily attendance, internal marks, user accounts, trigger audit logs, and configurable IA rules.
- Connects React.js frontend to Python Flask REST API and MySQL 8.0 (`student_attendance_management`).

**Limitations**:
- **Email Reset Not Configured**: Automated SMTP email password reset is intentionally omitted in this local academic setup; password resets are performed securely by an Admin through the *Manage User Accounts* page.
- **Pending Official IA Formula**: Individual IA1, IA2, IA3, and Assignment marks are stored and validated against configurable limits, while `Total_IA_Marks` remains marked as pending confirmation until the official university/department formula is confirmed in *Admin Settings*.
- **Single-Institution Local Deployment**: Configured for local academic demonstration (`127.0.0.1`) rather than multi-campus cloud deployment.

### 1.6 Sustainable Development Goal
This project aligns with **United Nations Sustainable Development Goal 9 (SDG 9): Industry, Innovation and Infrastructure**—specifically building resilient, reliable digital academic infrastructure and fostering institutional innovation. Replacing fragile paper registers with a normalized relational database, automated integrity triggers, and accessible web portals reduces administrative waste, improves record durability, and modernizes educational service delivery.

---

## CHAPTER 2: REQUIREMENT SPECIFICATION

### 2.1 Functional Requirements
**Admin**:
- Authenticate securely and view real-time institution statistics and recent trigger audit logs.
- Create, read, update, search, and delete Sections, Students, Faculty, and Courses.
- Assign faculty members to courses and enforce foreign-key protections.
- View all attendance and internal marks records; generate attendance (including cursor-based shortage reports) and marks reports.
- Manage user accounts (activate, lock, delete, and perform administrative password resets) and configure IA scheme maximums/formulas in Admin Settings.

**Faculty**:
- Authenticate securely and access only courses assigned via `COURSE.Faculty_ID`.
- View assigned course details and students enrolled/tracked in their courses.
- Mark daily attendance (bulk or individual), view attendance logs, and update or delete attendance entries for assigned courses.
- Enter and update `IA1_Marks`, `IA2_Marks`, `IA3_Marks`, and `Assignment_Marks` for students in assigned courses.
- Generate course-scoped attendance and academic performance reports and manage their own profile.

**Student**:
- Register via Student Registration (when enabled) and sign in securely with USN.
- View personal details (including decomposed `First_Name`, `Middle_Name`, `Last_Name`), assigned section, and enrolled courses.
- Inspect day-by-day attendance records and dynamically computed course-wise and overall attendance percentages.
- View IA1, IA2, IA3, and Assignment marks (on unified and dedicated pages) and view consolidated Academic Performance Reports.
- Never view or modify another student's private academic records.

### 2.2 Non-Functional Requirements
- **Security**: Werkzeug `scrypt` password hashing, HTTP-only session cookies, parameterized SQL queries (preventing SQL injection), backend role enforcement on every protected endpoint, and `.env` secret isolation.
- **Performance**: Secondary B-Tree indexes on `STUDENT(Last_Name, First_Name)`, `ATTENDANCE(Course_ID, Attendance_Date)`, `MARKS(Course_ID)`, and `AUDIT_LOG(Table_Name, Action_Date)`, plus MySQL connection pooling.
- **Reliability**: ACID transactions (`COMMIT`/`ROLLBACK`) for multi-step writes (registration, bulk attendance) and MySQL `SIGNAL` validation triggers.
- **Usability**: Clean, responsive multi-page React UI with consistent navigation, search/filter/pagination controls, loading states, and confirmation dialogs for destructive actions.
- **Maintainability**: Modular Flask Blueprints, shared React UI primitives, and separated SQL scripts (`00`–`13`).
- **Scalability**: Normalized 3NF schema and stateless REST endpoints backed by pooled MySQL connections allow straightforward expansion to additional departments and semesters.

### 2.3 Hardware Requirements

| Component | Minimum Specification | Recommended Specification |
|---|---|---|
| Processor | Dual-Core 2.0 GHz x64 CPU | Quad-Core Intel i5 / AMD Ryzen 5 or higher |
| RAM | 4 GB | 8 GB or higher |
| Storage | 2 GB free disk space | 10 GB SSD free space |
| Display | 1280 × 720 resolution | 1920 × 1080 Full HD |

### 2.4 Software Requirements

| Software / Tool | Version / Role Used |
|---|---|
| Operating System | Windows 11 / Windows 10 (64-bit) |
| Frontend | React.js 18.3, React Router 7.1, Axios 1.7, Vite 6.4 |
| Backend Runtime | Python 3.10.10 |
| Backend Framework | Flask 3.1.3, Flask-CORS 6.0.5, Werkzeug 3.1.5, python-dotenv 1.2.4 |
| Database Server | MySQL Community Server 8.0.46 |
| Database Tool | MySQL Workbench 8.0 & MySQL CLI (`mysql.exe`) |
| DB Driver | `mysql-connector-python` 26.10.0 |
| Testing | `pytest` 9.2.0, `requests` |
| Browser & Dev Tools | Google Chrome / Microsoft Edge, VS Code, Node.js v24.14.1, npm 11.11.0 |

---

## CHAPTER 3: SYSTEM ANALYSIS AND DESIGN

### 3.1 Existing and Proposed System

| Aspect | Existing Manual / Spreadsheet System | Proposed Full-Stack DBMS System |
|---|---|---|
| Storage | Paper attendance books & isolated Excel files | Centralized MySQL 8.0 3NF relational database |
| Data Integrity | No foreign key, unique, or range checks | `PK`, `FK`, `UNIQUE`, `CHECK`, and `BEFORE INSERT/UPDATE` triggers |
| Attendance Calculation | Manual counting prone to arithmetic errors | Dynamic SQL aggregation & cursor eligibility report |
| Marks Tracking | Mixed spreadsheets; accidental overwrites | Separated IA1/IA2/IA3/Assignment fields + `AUDIT_LOG` trigger history |
| Access Control | Shared files with no role separation | Session auth + strict Admin, Faculty, and Student RBAC |
| Student Visibility | Students wait for printed notice-board lists | Real-time self-service Student portal |

### 3.2 Three-Tier Architecture
1. **Presentation Layer (React.js)**: Renders 59 dedicated pages across Public, Admin, Faculty, and Student layouts using React Router and communicates asynchronously with Flask over JSON/HTTP using Axios (`withCredentials: true`).
2. **Application Layer (Python Flask REST API)**: Implements modular Blueprints (`auth`, `section`, `student`, `faculty`, `course`, `attendance`, `marks`, `report`, `admin`), input validation (`validators.py`), session/role middleware (`middleware.py`), configurable IA calculation (`marks_calculator.py`), and parameterized database helpers (`database.py`).
3. **Data Layer (MySQL 8.0)**: Stores the 6 core entities and 3 technical tables in InnoDB, enforcing referential integrity, triggers, stored procedures, cursors, and ACID transactions.

*Diagram*: [03_three_tier_architecture.svg](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/diagrams/03_three_tier_architecture.svg)

### 3.3 System Modules
- **Authentication & RBAC Module (`auth_routes.py`, `middleware.py`)**: Handles login, logout, student self-registration, profile updates, Werkzeug password hashing, and `@login_required` / `@role_required` guards.
- **Admin Management Module (`admin_routes.py`, `section_routes.py`, `student_routes.py`, `faculty_routes.py`, `course_routes.py`)**: Provides CRUD, search, user account lifecycle management, IA scheme settings, and live database metadata inspection.
- **Faculty Academic Module (`attendance_routes.py`, `marks_routes.py`)**: Restricts operations to courses assigned to the logged-in faculty member (`COURSE.Faculty_ID`), supporting daily attendance marking/updating and IA/assignment marks entry.
- **Student Self-Service Module**: Exposes read-only academic records strictly filtered by `Student_ID = current_user.Related_ID`.
- **Reporting & Configurable IA Engine (`report_routes.py`, `marks_calculator.py`)**: Aggregates live attendance percentages (including cursor-based shortage classification) and keeps IA components separate from unfinalized totals.

*Diagram*: [04_module_diagram.svg](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/diagrams/04_module_diagram.svg)

### 3.4 Level-0 Data Flow Diagram
The Level-0 Context DFD models the three external entities (**ADMIN**, **FACULTY**, and **STUDENT**) exchanging configuration, academic records, attendance entries, marks, and generated reports with Process 0 (*Student Attendance and Internal Marks Management System*).

*Diagram*: [05_level0_dfd.svg](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/diagrams/05_level0_dfd.svg)

---

## CHAPTER 4: DATABASE DESIGN

### 4.1 ER Diagram
The ER design faithfully preserves the original Chen-notation specification:
- **6 Entities**: `SECTION`, `STUDENT`, `ATTENDANCE` (weak entity), `MARKS`, `COURSE`, `FACULTY`.
- **Composite Attribute**: `Student_Name` on `STUDENT` branches into `First_Name`, `Middle_Name`, and `Last_Name`.
- **Derived Attributes**: `Attendance_Percentage` (on `ATTENDANCE`) and `Total_IA_Marks` (on `MARKS`) shown in dashed ovals and computed dynamically rather than stored.
- **Weak Entity**: `ATTENDANCE` (double rectangle) identified by `Has` (`STUDENT` 1:N) and `Records` (`COURSE` 1:N) with discriminator `Attendance_Date`.
- **Relationships & Participation**:
  - `SECTION` (1, partial) — `Contains` — (N, total) `STUDENT`
  - `STUDENT` (1, partial) — `Has` (identifying) — (N, total) `ATTENDANCE`
  - `COURSE` (1, partial) — `Records` (identifying) — (N, total) `ATTENDANCE`
  - `STUDENT` (1, partial) — `Obtains` — (N, total) `MARKS`
  - `COURSE` (1, partial) — `Contains` — (N, total) `MARKS` *(note: relationship name `Contains` appears on both `SECTION–STUDENT` and `COURSE–MARKS` in the original diagram and is preserved as-is)*
  - `FACULTY` (1, partial) — `Handles` — (N, total) `COURSE`

*Diagram*: [01_er_diagram_chen.svg](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/diagrams/01_er_diagram_chen.svg)

### 4.2 Entities and Attributes

| Entity | Type | Primary Key / Discriminator | Attributes & Constraints |
|---|---|---|---|
| `SECTION` | Strong | `Section_ID` (PK) | `Section_Name`, `Semester` (`CHECK 1..8`), `Department`, `UNIQUE(Section_Name, Semester, Department)` |
| `STUDENT` | Strong | `Student_ID` (PK) | `First_Name`, `Middle_Name` (`NULL` allowed), `Last_Name`, `USN` (`UNIQUE`), `Email` (`UNIQUE`), `Phone`, `Section_ID` (`FK NOT NULL`) |
| `ATTENDANCE` | Weak | `(Student_ID, Course_ID, Attendance_Date)` | `Student_ID` (`FK`), `Course_ID` (`FK`), `Attendance_Date` (Discriminator), `Status` (`CHECK IN ('Present','Absent')`); `Attendance_Percentage` derived |
| `MARKS` | Strong | `Marks_ID` (PK) | `IA1_Marks`, `IA2_Marks`, `IA3_Marks`, `Assignment_Marks`, `Student_ID` (`FK NOT NULL`), `Course_ID` (`FK NOT NULL`), `UNIQUE(Student_ID, Course_ID)`; `Total_IA_Marks` derived |
| `COURSE` | Strong | `Course_ID` (PK) | `Course_Code` (`UNIQUE`), `Course_Name`, `Credits` (`CHECK 1..10`), `Faculty_ID` (`FK NOT NULL`) |
| `FACULTY` | Strong | `Faculty_ID` (PK) | `Faculty_Name`, `Email` (`UNIQUE`), `Phone`, `Department` |

**Separated Technical Tables**:
- `USERS`: `User_ID` (PK), `Username` (UQ), `Password_Hash`, `Role` (`Admin`/`Faculty`/`Student`), `Related_ID`, `Created_At`, `Account_Status`
- `AUDIT_LOG`: `Audit_ID` (PK), `Action_Type`, `Table_Name`, `Record_ID`, `Old_Value`, `New_Value`, `Action_By`, `Action_Date`
- `IA_SCHEME_CONFIG`: `Config_ID` (PK=1), `IA1_Max`, `IA2_Max`, `IA3_Max`, `Assignment_Max`, `Formula_Type`, `Scaled_IA_Max`, `Scheme_Confirmed`, `Scheme_Notes`, `Updated_At`

### 4.3 Relational Schema
*Diagram*: [02_relational_schema.svg](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/diagrams/02_relational_schema.svg)

### 4.4 Normalization
The full worked progression from Unnormalized Form (UNF) → 1NF (decomposing `Student_Name` and repeating groups) → 2NF (removing partial dependencies on `Student_ID`, `Course_ID`, and `(Student_ID, Course_ID)`) → 3NF (removing transitive dependencies `Student_ID → Section_ID → {Section_Name, Semester, Department}` and `Course_ID → Faculty_ID → {Faculty_Name, Email, Phone, Department}`) is documented in [01_normalization.md](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/docs/01_normalization.md).

### 4.5 Database Constraints
Verified live in `INFORMATION_SCHEMA.TABLE_CONSTRAINTS` on `student_attendance_management`:
- **PRIMARY KEY (9)**: One on each of the 9 tables, including composite PK `(Student_ID, Course_ID, Attendance_Date)` on `ATTENDANCE`.
- **FOREIGN KEY (6)**: Enforcing all 6 ER relationships (`ON UPDATE CASCADE`; `ON DELETE RESTRICT` on `STUDENT→SECTION` and `COURSE→FACULTY`; `ON DELETE CASCADE` on `ATTENDANCE` and `MARKS`).
- **UNIQUE (7)**: `USN`, `STUDENT.Email`, `FACULTY.Email`, `Course_Code`, `USERS.Username`, `(Section_Name, Semester, Department)`, `(Student_ID, Course_ID)` in `MARKS`.
- **CHECK (8)**: Semester `1..8`, Credits `1..10`, Attendance Status `('Present','Absent')`, non-negative marks, valid `AUDIT_LOG.Action_Type`, and `IA_SCHEME_CONFIG` bounds.
- **NOT NULL & DEFAULT**: Total participation on N-side foreign keys (`NOT NULL`), default `Status='Absent'`, `Account_Status='Active'`, and `DEFAULT CURRENT_TIMESTAMP`.

---

## CHAPTER 5: IMPLEMENTATION

### 5.1 Database Tool
MySQL Community Server `8.0.46` running on `127.0.0.1:3306` with **MySQL Workbench 8.0** and **MySQL CLI** (`mysql.exe`) was used to create `student_attendance_management`, configure a dedicated least-privilege development user `'dbms_app_user'` scoped strictly to `student_attendance_management.*`, and run all 13 SQL scripts (`01_create_database.sql` through `13_transactions.sql`).

### 5.2 Frontend, Backend and Connectivity
- **Backend**: Flask REST API (`backend/app.py`) loads database credentials and `SECRET_KEY` from `backend/.env` via `config.py`, opens a pooled `mysql.connector` connection (`database.py`), sets `@app_user` for trigger audit attribution, and executes parameterized SQL queries (`%s` placeholders) across 9 modular Blueprints.
- **Frontend**: React 18 + React Router v7 (`frontend/src/App.jsx`) maps 59 separate pages using `PublicLayout` and `DashboardLayout`, communicating with Flask via Axios (`frontend/src/services/api.js`) with HTTP-only session cookies (`withCredentials: true`).

### 5.3 CREATE TABLE Statements
Full DDL statements are implemented in [02_create_tables.sql](file:///C:/Users/Rakshitha/.gemini/antigravity/scratch/student-attendance-marks-system/sql/02_create_tables.sql). Key highlights include:
- Composite `Student_Name` stored as `First_Name`, `Middle_Name`, `Last_Name` in `STUDENT`.
- Weak entity `ATTENDANCE` with `PRIMARY KEY (Student_ID, Course_ID, Attendance_Date)`.
- `MARKS` with `UNIQUE KEY uq_marks_student_course (Student_ID, Course_ID)`.

### 5.4 SQL Queries and Outputs
Real verified outputs captured directly from MySQL `8.0.46` (`tests/capture_sql_outputs.py`):

1. **INNER JOIN (`06_join_queries.sql`) — Sample Output**:
```text
('1MS23CS001', 'Aarav Sharma', 'A', 'BCS501', 'Dr. Ananya Rao', IA1=26, IA2=28, IA3=25, Assign=18)
('1MS23CS001', 'Aarav Sharma', 'A', 'BCS503', 'Dr. Ananya Rao', IA1=24, IA2=27, IA3=29, Assign=19)
('1MS23CS002', 'Diya Nair',    'A', 'BCS501', 'Dr. Ananya Rao', IA1=22, IA2=25, IA3=24, Assign=17)
('1MS23CS002', 'Diya Nair',    'A', 'BCS503', 'Dr. Ananya Rao', IA1=29, IA2=28, IA3=30, Assign=20)
('1MS23CS003', 'Rohan Patil',  'A', 'BCS501', 'Dr. Ananya Rao', IA1=14, IA2=16, IA3=18, Assign=12)
```

2. **Aggregate + `GROUP BY` + `HAVING` Shortage Query (`08_aggregate_queries.sql`) — Actual Output**:

| USN | Student Name | Course Code | Conducted | Attended | Attendance % |
|---|---|---|---|---|---|
| 1MS23CS005 | Siddharth Joshi | BCS504 | 4 | 2 | 50.00% |
| 1MS24CS002 | Ishita Deshmukh | BCS301 | 4 | 2 | 50.00% |
| 1MS23CS003 | Rohan Patil | BCS501 | 5 | 3 | 60.00% |
| 1MS23CS003 | Rohan Patil | BCS503 | 5 | 3 | 60.00% |

3. **Index `EXPLAIN` Verification (`09_indexes_and_explain.sql`) — Actual Output**:
`EXPLAIN SELECT Student_ID, First_Name, Last_Name FROM STUDENT WHERE USN = '1MS23CS001'`
`table=STUDENT | type=const | possible_keys=uq_student_usn | key=uq_student_usn | rows=1`

### 5.5 CRUD Operations
Real MySQL-backed CRUD operations are exposed through Flask API routes and dedicated React forms/tables for Students, Faculty, Sections, Courses, Attendance, Marks, and User Accounts, complete with confirmation modals and FK restriction handling (`HTTP 409`).

### 5.6 Advanced SQL Features
- **Triggers (`10_triggers.sql`)**: 7 active triggers (`trg_attendance_before_insert`, `trg_attendance_before_update`, `trg_marks_before_insert`, `trg_marks_before_update`, `trg_attendance_after_insert`, `trg_marks_after_update`, `trg_attendance_after_delete`) validating values via `SIGNAL SQLSTATE '45000'` and writing audit trails to `AUDIT_LOG`.
- **Stored Procedures (`11_stored_procedures.sql`)**: `sp_calc_attendance_percentage`, `sp_calc_total_internal_marks`, `sp_get_student_academic_info`, `sp_generate_attendance_summary`, `sp_generate_marks_summary`.
- **Cursor (`12_cursors.sql`)**: `sp_cursor_process_attendance_summary(75.00)` declares `cur_attendance`, `NOT FOUND` handler, opens, fetches in `LOOP`, calculates `Classes_Needed_75`, closes cursor, and returned 20 verified rows (e.g., `1MS24CS002` in `BCS301`: `50.00%`, `Shortage`, `Classes_Needed_75=4`).
- **Transactions (`13_transactions.sql`)**: Demonstrates `START TRANSACTION` + `COMMIT` and `ROLLBACK` via `EXIT HANDLER FOR SQLEXCEPTION`, preventing partial inserts when a subsequent step fails trigger validation.

---

## CHAPTER 6: TESTING

All unit, integration, system, and edge-case tests below were executed against the real Flask application and live MySQL `8.0.46` database (`pytest -v tests/test_system.py`: **9/9 test functions passed in 8.06s**, plus live HTTP server probe `tests/test_live_servers.py` and `vite build`).

### 6.1 Unit Testing

| Test Case ID | Test Description | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| UT-01 | Email, phone, and USN validators | Valid & malformed strings | Valid returns `True`; invalid returns `False` | Returned expected booleans | PASS |
| UT-02 | Integer & ISO date parsers | `"25"`, `"abc"`, `"45"`, `"2026-99-99"` | Valid parsed; invalid rejected with message | Returned exact validation messages | PASS |
| UT-03 | Configurable IA total (Unconfirmed) | `IA=(25,28,20), Assign=18, Confirmed=False` | `total_ia_marks = None` | `total_ia_marks = None` | PASS |
| UT-04 | Configurable IA total (Confirmed Best-2) | `IA=(24,28,20), Assign=18, Confirmed=True` | `total_ia_marks = 44.0 / 50` | `total_ia_marks = 44.0 / 50` | PASS |

### 6.2 Integration and System Testing

| Test Case ID | Test Description | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| IT-01 | Flask ↔ MySQL health & overview | `GET /api/health`, `GET /api/public/overview` | `200 OK`, MySQL `8.0.46`, sample counts | `200 OK`, 4 sections, 12 students, 5 faculty, 8 courses | PASS |
| IT-02 | Stored procedures & Cursor live execution | `CALL sp_calc_attendance_percentage(1,1)`, `sp_cursor_process_attendance_summary(75)` | `100.0%`, 20 cursor rows with Eligible/Shortage | Returned `100.0%` and 20 rows | PASS |
| IT-03 | MySQL validation & audit triggers | Invalid status `'Late'`, IA1=99, valid insert+delete | Invalid rejected (`45000`); valid logged in `AUDIT_LOG` | Rejections raised; `AUDIT_LOG` incremented by 2+ | PASS |
| IT-04 | Live HTTP + CORS + SPA deep-route refresh | Flask `:5000` + Vite preview `:4173` | `200 OK` on `/admin/students`, `/faculty/attendance/mark`, `/student/reports` | All 6 sampled deep routes & CORS login `200 OK` | PASS |
| ST-01 | Admin CRUD lifecycle (Section → Student → Delete) | Create Sec Z, Student `1MS23TE001`, FK test, Update, Delete | Created, FK block `409`, updated, cleaned up | All HTTP status codes matched | PASS |
| ST-02 | Faculty workflow & course scoping | Login `ananya.rao@college.edu`, mark/update/delete Course 1, probe Course 2 | Course 1 allowed; Course 2 returns `403` | `201/200` on Course 1; `403` on Course 2 | PASS |
| ST-03 | Student privacy & academic retrieval | Login `1MS23CS001`, view own %/marks, probe Student 2 & Admin API | Own data `200`; Student 2 & Admin return `403` | `200` own data; `403` unauthorized | PASS |

### 6.3 Edge Case Testing

| Test Case ID | Edge Case | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| EC-01 | Duplicate USN | `USN = "1MS23CS001"` | `409 Conflict` | `409 Conflict` | PASS |
| EC-02 | Duplicate Email | `Email = "aarav.sharma@student.edu"` | `409 Conflict` | `409 Conflict` | PASS |
| EC-03 | Missing required fields | `POST /api/students` with only `First_Name` | `400 Bad Request` | `400 Bad Request` | PASS |
| EC-04 | Invalid marks (> configured max) | `IA1_Marks = 95` (max 30) | `400 Bad Request` + DB trigger block | `400 Bad Request` | PASS |
| EC-05 | Invalid attendance status | `Status = "Late"` | `400 Bad Request` + DB trigger block | `400 Bad Request` | PASS |
| EC-06 | Invalid login credentials | `admin@college.edu` + wrong password | `401 Unauthorized` | `401 Unauthorized` | PASS |
| EC-07 | Incorrect user role | Student calling `GET /api/admin/dashboard` & `POST /api/marks` | `403 Forbidden` | `403 Forbidden` | PASS |
| EC-08 | Unauthenticated API access | `GET /api/students` without cookie | `401 Unauthorized` | `401 Unauthorized` | PASS |
| EC-09 | Unauthorized course access | Faculty 1 accessing Course 2 | `403 Forbidden` | `403 Forbidden` | PASS |
| EC-10 | Invalid foreign key & FK delete guard | `Faculty_ID = 99999`; delete Section with students | `400` on bad FK; `409` on FK delete | `400` and `409` returned | PASS |
| EC-11 | Empty search results | `GET /api/students?q=ZZZZ_NO_SUCH_STUDENT_999` | `200 OK` with `[]` | `200 OK` with `[]` | PASS |
| EC-12 | Missing attendance records | Newly registered student `1MS23CS777` | `Attendance_Percentage: null` (no divide-by-zero) | Returned `None` cleanly (`200 OK`) | PASS |
| EC-13 | Missing marks records | Newly registered student `1MS23CS777` | `200 OK` with `[]` | `200 OK` with `[]` | PASS |
| EC-14 | Invalid input types | `Credits = "abc"`, `Attendance_Date = "2026-99-99"` | `400 Bad Request` | `400 Bad Request` | PASS |
| EC-15 | Access another student's records | Student 1 requesting `GET /api/students/2` | `403 Forbidden` | `403 Forbidden` | PASS |

*Note*: Interactive visual UI inspection in a desktop browser is left for final local demonstration after starting the Flask and Vite dev servers.

---

## CHAPTER 7: RESULTS AND SCREENSHOTS

### Verified Execution Results
- **Database State**: 9 tables populated (`SECTION`: 4, `FACULTY`: 5, `COURSE`: 8, `STUDENT`: 12, `ATTENDANCE`: 87, `MARKS`: 20, `USERS`: 12, `IA_SCHEME_CONFIG`: 1, plus live trigger entries in `AUDIT_LOG`).
- **Frontend Production Build**: `vite build` transformed 1,714 modules into production assets (`dist/index.html`, CSS, JS) in 11.23 seconds with zero errors.
- **Automated Test Suite**: 9/9 pytest modules (covering all unit, integration, system, trigger, procedure, cursor, and 15 edge cases) passed in 8.06 seconds.

### Screenshot Capture Checklist (For Local Project Demo)
Start the backend (`python backend/app.py`) and frontend (`npm run dev` in `frontend/`), open `http://localhost:5173`, and capture screenshots for your printed report:
1. Home Page (`/`) & Login Page (`/login`)
2. Admin Dashboard (`/admin/dashboard`), Manage Students (`/admin/students`), and Admin Settings (`/admin/settings`)
3. Faculty Mark Attendance (`/faculty/attendance/mark`) & Enter Internal Marks (`/faculty/marks/add`)
4. Student Attendance Percentage (`/student/attendance-percentage`), My Internal Marks (`/student/marks`), and Academic Performance Report (`/student/reports`)
5. MySQL Workbench EER / query execution screenshots for `SHOW TRIGGERS` and `CALL sp_cursor_process_attendance_summary(75.00)`

---

## CHAPTER 8: CONCLUSION AND FUTURE ENHANCEMENTS

### Conclusion
The **Student Attendance and Internal Marks Management System** demonstrates end-to-end relational database engineering integrated with a multi-page full-stack web application. By preserving the six original ER entities (`SECTION`, `STUDENT`, weak entity `ATTENDANCE`, `MARKS`, `COURSE`, `FACULTY`), normalizing to 3NF, enforcing constraints and validation/audit triggers in MySQL 8.0, keeping IA calculations configurable, and separating every major feature into dedicated React routes secured by Flask session RBAC, the system eliminates manual spreadsheet errors and delivers transparent academic tracking.

### Future Enhancements
- **SMTP Email Notifications**: Configure institutional SMTP to deliver automated attendance-shortage alerts (<75%) and verified self-service password reset links.
- **CSV / PDF Export**: Add downloadable PDF transcripts and Excel attendance registers for semester-end university submission.
- **Timetable & Biometric Integration**: Link session timestamps with classroom timetables or RFID/biometric attendance feeds.
- **Finalized Scheme Lock**: Lock `IA_SCHEME_CONFIG` once official university evaluation rules are ratified by department faculty.

---

## REFERENCES
1. Silberschatz, A., Korth, H. F., & Sudarshan, S., *Database System Concepts* (7th Edition), McGraw-Hill Education.
2. Elmasri, R., & Navathe, S. B., *Fundamentals of Database Systems* (7th Edition), Pearson.
3. Oracle Corporation, *MySQL 8.0 Reference Manual* — Triggers, Stored Procedures, Cursors, and Constraints: https://dev.mysql.com/doc/refman/8.0/en/
4. Pallets Projects, *Flask Documentation (3.x)* & *Werkzeug Security Helpers*: https://flask.palletsprojects.com/
5. Meta / React Team & Remix Software, *React Documentation* & *React Router Documentation*: https://react.dev/ and https://reactrouter.com/
6. United Nations, *Sustainable Development Goal 9: Industry, Innovation and Infrastructure*: https://sdgs.un.org/goals/goal9

---

## APPENDIX

### Appendix A: Complete Route Map (59 Dedicated Pages)
- **Public (6)**: `/`, `/about`, `/contact`, `/register`, `/login`, `/forgot-password`
- **Admin (26)**: `/admin/dashboard`, `/admin/profile`, `/admin/students`, `/admin/students/add`, `/admin/students/edit/:id`, `/admin/students/view/:id`, `/admin/faculty`, `/admin/faculty/add`, `/admin/faculty/edit/:id`, `/admin/faculty/view/:id`, `/admin/sections`, `/admin/sections/add`, `/admin/sections/edit/:id`, `/admin/courses`, `/admin/courses/add`, `/admin/courses/edit/:id`, `/admin/courses/view/:id`, `/admin/attendance`, `/admin/marks`, `/admin/users`, `/admin/reports/attendance`, `/admin/reports/marks`, `/admin/search/students`, `/admin/search/faculty`, `/admin/search/courses`, `/admin/settings`
- **Faculty (13)**: `/faculty/dashboard`, `/faculty/profile`, `/faculty/courses`, `/faculty/courses/:id`, `/faculty/students`, `/faculty/attendance/mark`, `/faculty/attendance`, `/faculty/attendance/update`, `/faculty/marks/add`, `/faculty/marks`, `/faculty/marks/update` (`/faculty/marks/edit/:id`), `/faculty/reports/attendance`, `/faculty/reports/performance`
- **Student (14)**: `/student/dashboard`, `/student/profile`, `/student/personal-details`, `/student/section`, `/student/courses`, `/student/courses/:id`, `/student/attendance`, `/student/attendance-percentage`, `/student/marks`, `/student/marks/ia1`, `/student/marks/ia2`, `/student/marks/ia3`, `/student/marks/assignment`, `/student/reports`

### Appendix B: Demonstration Login Credentials (Sample Seed Data)
- **Admin**: `admin@college.edu` / `Admin@123`
- **Faculty**: `ananya.rao@college.edu` / `Faculty@123`
- **Student**: `1MS23CS001` / `Student@123`

### Appendix C: Local Run Commands
1. **Start Backend API**: `python backend/app.py` (runs on `http://127.0.0.1:5000`)
2. **Start Frontend Dev Server**: Inside `frontend/`, run `npm run dev` (runs on `http://localhost:5173`)
3. **Run Automated Tests**: `python -m pytest -v tests/test_system.py`
