-- ============================================================================
-- 02_create_tables.sql
-- Purpose: Create the 6 core ER entities faithfully matching:
--          1. ER_Diagram_with_Composite_Attribute (1).pdf
--          2. Relational_Schema_with_Composite_Attribute.pdf
--          plus 3 clearly separated technical tables (USERS, AUDIT_LOG,
--          IA_SCHEME_CONFIG) for authentication, auditing, and configurable
--          internal marks scheme settings.
-- ============================================================================

USE student_attendance_management;

-- ============================================================================
-- PART A: ORIGINAL SIX CORE ENTITIES (Preserved from ER & Relational Schema)
-- ============================================================================

-- 1. SECTION (Strong Entity)
CREATE TABLE IF NOT EXISTS SECTION (
    Section_ID   INT AUTO_INCREMENT PRIMARY KEY,
    Section_Name VARCHAR(30) NOT NULL,
    Semester     INT NOT NULL,
    Department   VARCHAR(50) NOT NULL,
    CONSTRAINT chk_section_semester CHECK (Semester BETWEEN 1 AND 8),
    CONSTRAINT uq_section_identity UNIQUE (Section_Name, Semester, Department)
) ENGINE=InnoDB;

-- 2. FACULTY (Strong Entity)
CREATE TABLE IF NOT EXISTS FACULTY (
    Faculty_ID   INT AUTO_INCREMENT PRIMARY KEY,
    Faculty_Name VARCHAR(50) NOT NULL,
    Email        VARCHAR(50) NOT NULL,
    Phone        VARCHAR(15) NOT NULL,
    Department   VARCHAR(50) NOT NULL,
    CONSTRAINT uq_faculty_email UNIQUE (Email)
) ENGINE=InnoDB;

-- 3. STUDENT (Strong Entity)
-- Note: Composite attribute `Student_Name` is decomposed into First_Name,
--       Middle_Name (nullable), and Last_Name. Total participation in
--       SECTION (`Contains`) is enforced via Section_ID INT NOT NULL.
CREATE TABLE IF NOT EXISTS STUDENT (
    Student_ID  INT AUTO_INCREMENT PRIMARY KEY,
    First_Name  VARCHAR(30) NOT NULL,
    Middle_Name VARCHAR(30) NULL,
    Last_Name   VARCHAR(30) NOT NULL,
    USN         VARCHAR(15) NOT NULL,
    Email       VARCHAR(50) NOT NULL,
    Phone       VARCHAR(15) NOT NULL,
    Section_ID  INT NOT NULL,
    CONSTRAINT uq_student_usn UNIQUE (USN),
    CONSTRAINT uq_student_email UNIQUE (Email),
    CONSTRAINT fk_student_section
        FOREIGN KEY (Section_ID) REFERENCES SECTION(Section_ID)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. COURSE (Strong Entity)
-- Note: Total participation in FACULTY (`Handles`) is enforced via
--       Faculty_ID INT NOT NULL.
CREATE TABLE IF NOT EXISTS COURSE (
    Course_ID   INT AUTO_INCREMENT PRIMARY KEY,
    Course_Code VARCHAR(10) NOT NULL,
    Course_Name VARCHAR(60) NOT NULL,
    Credits     INT NOT NULL,
    Faculty_ID  INT NOT NULL,
    CONSTRAINT uq_course_code UNIQUE (Course_Code),
    CONSTRAINT chk_course_credits CHECK (Credits BETWEEN 1 AND 10),
    CONSTRAINT fk_course_faculty
        FOREIGN KEY (Faculty_ID) REFERENCES FACULTY(Faculty_ID)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. ATTENDANCE (Weak Entity)
-- Note: Weak entity owned by STUDENT (`Has`) and COURSE (`Records`) with
--       discriminator `Attendance_Date`. Composite Primary Key:
--       (Student_ID, Course_ID, Attendance_Date).
--       Derived attribute `Attendance_Percentage` is NOT stored.
CREATE TABLE IF NOT EXISTS ATTENDANCE (
    Student_ID      INT NOT NULL,
    Course_ID       INT NOT NULL,
    Attendance_Date DATE NOT NULL,
    Status          VARCHAR(7) NOT NULL DEFAULT 'Absent',
    PRIMARY KEY (Student_ID, Course_ID, Attendance_Date),
    CONSTRAINT chk_attendance_status CHECK (Status IN ('Present', 'Absent')),
    CONSTRAINT fk_attendance_student
        FOREIGN KEY (Student_ID) REFERENCES STUDENT(Student_ID)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_attendance_course
        FOREIGN KEY (Course_ID) REFERENCES COURSE(Course_ID)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. MARKS (Strong Entity)
-- Note: Derived attribute `Total_IA_Marks` is NOT stored; it is computed
--       dynamically according to configurable rules in IA_SCHEME_CONFIG.
CREATE TABLE IF NOT EXISTS MARKS (
    Marks_ID         INT AUTO_INCREMENT PRIMARY KEY,
    IA1_Marks        INT NOT NULL DEFAULT 0,
    IA2_Marks        INT NOT NULL DEFAULT 0,
    IA3_Marks        INT NOT NULL DEFAULT 0,
    Assignment_Marks INT NOT NULL DEFAULT 0,
    Student_ID       INT NOT NULL,
    Course_ID        INT NOT NULL,
    CONSTRAINT uq_marks_student_course UNIQUE (Student_ID, Course_ID),
    CONSTRAINT chk_marks_non_negative CHECK (
        IA1_Marks >= 0 AND IA2_Marks >= 0 AND IA3_Marks >= 0 AND Assignment_Marks >= 0
    ),
    CONSTRAINT fk_marks_student
        FOREIGN KEY (Student_ID) REFERENCES STUDENT(Student_ID)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_marks_course
        FOREIGN KEY (Course_ID) REFERENCES COURSE(Course_ID)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- PART B: ADDITIONAL TECHNICAL TABLES (Authentication, Auditing, Config)
-- ============================================================================

-- 7. USERS (Authentication and Role-Based Authorization)
CREATE TABLE IF NOT EXISTS USERS (
    User_ID        INT AUTO_INCREMENT PRIMARY KEY,
    Username       VARCHAR(60) NOT NULL,
    Password_Hash  VARCHAR(255) NOT NULL,
    Role           ENUM('Admin', 'Faculty', 'Student') NOT NULL,
    Related_ID     INT NULL,
    Created_At     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Account_Status ENUM('Active', 'Inactive', 'Locked') NOT NULL DEFAULT 'Active',
    CONSTRAINT uq_users_username UNIQUE (Username)
) ENGINE=InnoDB;

-- 8. AUDIT_LOG (Database Audit Trail populated by Triggers & App)
CREATE TABLE IF NOT EXISTS AUDIT_LOG (
    Audit_ID    INT AUTO_INCREMENT PRIMARY KEY,
    Action_Type VARCHAR(20) NOT NULL,
    Table_Name  VARCHAR(50) NOT NULL,
    Record_ID   VARCHAR(100) NOT NULL,
    Old_Value   TEXT NULL,
    New_Value   TEXT NULL,
    Action_By   VARCHAR(60) NOT NULL DEFAULT 'SYSTEM',
    Action_Date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_audit_action_type CHECK (Action_Type IN ('INSERT', 'UPDATE', 'DELETE'))
) ENGINE=InnoDB;

-- 9. IA_SCHEME_CONFIG (Configurable Maximum Marks & Formula Rules)
-- Note: Keeps IA maximum limits and total calculation rule configurable
--       until officially finalized by faculty.
CREATE TABLE IF NOT EXISTS IA_SCHEME_CONFIG (
    Config_ID        INT PRIMARY KEY DEFAULT 1,
    IA1_Max          INT NOT NULL DEFAULT 30,
    IA2_Max          INT NOT NULL DEFAULT 30,
    IA3_Max          INT NOT NULL DEFAULT 30,
    Assignment_Max   INT NOT NULL DEFAULT 20,
    Formula_Type     VARCHAR(40) NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    Scaled_IA_Max    INT NOT NULL DEFAULT 30,
    Scheme_Confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    Scheme_Notes     VARCHAR(255) NOT NULL DEFAULT 'Individual IA1, IA2, IA3, and Assignment marks are tracked separately; final total formula pending confirmation.',
    Updated_At       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_config_single_row CHECK (Config_ID = 1),
    CONSTRAINT chk_config_positive_max CHECK (
        IA1_Max > 0 AND IA2_Max > 0 AND IA3_Max > 0 AND Assignment_Max >= 0 AND Scaled_IA_Max > 0
    ),
    CONSTRAINT chk_config_formula_type CHECK (
        Formula_Type IN (
            'PENDING_CONFIRMATION',
            'BEST_TWO_AVG_PLUS_ASSIGNMENT',
            'ALL_THREE_AVG_PLUS_ASSIGNMENT',
            'SUM_ALL'
        )
    )
) ENGINE=InnoDB;

SHOW TABLES;
