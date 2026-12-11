-- ============================================================================
-- 03_insert_sample_data.sql
-- Purpose: Populate realistic academic sample data across all 6 core entities
--          plus initial IA_SCHEME_CONFIG and demo USERS accounts.
-- Demo Credentials (for academic testing only; never real personal data):
--   Admin   -> username: admin@college.edu        | password: Admin@123
--   Faculty -> username: ananya.rao@college.edu   | password: Faculty@123
--              (all sample faculty share demo password Faculty@123)
--   Student -> username: 1MS23CS001               | password: Student@123
--              (all sample students share demo password Student@123)
-- ============================================================================

USE student_attendance_management;

-- Clear existing data in reverse dependency order for clean repeatable seeding
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE AUDIT_LOG;
TRUNCATE TABLE USERS;
TRUNCATE TABLE MARKS;
TRUNCATE TABLE ATTENDANCE;
TRUNCATE TABLE COURSE;
TRUNCATE TABLE STUDENT;
TRUNCATE TABLE FACULTY;
TRUNCATE TABLE SECTION;
TRUNCATE TABLE IA_SCHEME_CONFIG;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. IA_SCHEME_CONFIG (Configurable defaults, unconfirmed until finalized)
INSERT INTO IA_SCHEME_CONFIG
    (Config_ID, IA1_Max, IA2_Max, IA3_Max, Assignment_Max, Formula_Type, Scaled_IA_Max, Scheme_Confirmed, Scheme_Notes)
VALUES
    (1, 30, 30, 30, 20, 'PENDING_CONFIRMATION', 30, FALSE,
     'Default configurable limits (IA1/2/3 max 30, Assignment max 20). Official total calculation formula pending faculty confirmation.');

-- 2. SECTION (4 sections)
INSERT INTO SECTION (Section_ID, Section_Name, Semester, Department) VALUES
    (1, 'A', 5, 'Computer Science and Engineering'),
    (2, 'B', 5, 'Computer Science and Engineering'),
    (3, 'A', 3, 'Computer Science and Engineering'),
    (4, 'A', 5, 'Information Science and Engineering');

-- 3. FACULTY (5 faculty members)
INSERT INTO FACULTY (Faculty_ID, Faculty_Name, Email, Phone, Department) VALUES
    (1, 'Dr. Ananya Rao',      'ananya.rao@college.edu',      '9845011001', 'Computer Science and Engineering'),
    (2, 'Prof. Vikram Kulkarni','vikram.kulkarni@college.edu','9845011002', 'Computer Science and Engineering'),
    (3, 'Dr. Meera Iyer',      'meera.iyer@college.edu',      '9845011003', 'Computer Science and Engineering'),
    (4, 'Prof. Karthik Hegde', 'karthik.hegde@college.edu',   '9845011004', 'Information Science and Engineering'),
    (5, 'Prof. Sneha Desai',   'sneha.desai@college.edu',     '9845011005', 'Computer Science and Engineering');

-- 4. COURSE (8 courses assigned to faculty)
INSERT INTO COURSE (Course_ID, Course_Code, Course_Name, Credits, Faculty_ID) VALUES
    (1, 'BCS501', 'Software Engineering and Project Management', 4, 1),
    (2, 'BCS502', 'Computer Networks',                         4, 2),
    (3, 'BCS503', 'Database Management Systems',               4, 1),
    (4, 'BCS504', 'Theory of Computation',                     3, 3),
    (5, 'BCS301', 'Data Structures and Applications',          4, 5),
    (6, 'BCS302', 'Digital Design and Computer Organization',  4, 2),
    (7, 'BIS501', 'Cloud Computing Fundamentals',              3, 4),
    (8, 'BIS502', 'Information Security',                      4, 4);

-- 5. STUDENT (12 students; some have NULL Middle_Name to show optionality)
INSERT INTO STUDENT (Student_ID, First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID) VALUES
    (1,  'Aarav',   'Suresh',  'Sharma',   '1MS23CS001', 'aarav.sharma@student.edu',   '9900112201', 1),
    (2,  'Diya',    NULL,      'Nair',     '1MS23CS002', 'diya.nair@student.edu',      '9900112202', 1),
    (3,  'Rohan',   'Prakash', 'Patil',    '1MS23CS003', 'rohan.patil@student.edu',    '9900112203', 1),
    (4,  'Kavya',   NULL,      'Menon',    '1MS23CS004', 'kavya.menon@student.edu',    '9900112204', 1),
    (5,  'Siddharth','Kiran',  'Joshi',    '1MS23CS005', 'siddharth.joshi@student.edu','9900112205', 2),
    (6,  'Neha',    NULL,      'Bhat',     '1MS23CS006', 'neha.bhat@student.edu',      '9900112206', 2),
    (7,  'Arjun',   'Mohan',   'Reddy',    '1MS23CS007', 'arjun.reddy@student.edu',    '9900112207', 2),
    (8,  'Priya',   NULL,      'Verma',    '1MS23CS008', 'priya.verma@student.edu',    '9900112208', 2),
    (9,  'Vivaan',  'Raj',     'Kamat',    '1MS24CS001', 'vivaan.kamat@student.edu',   '9900112209', 3),
    (10, 'Ishita',  NULL,      'Deshmukh', '1MS24CS002', 'ishita.deshmukh@student.edu','9900112210', 3),
    (11, 'Nikhil',  'Anand',   'Shetty',   '1MS23IS001', 'nikhil.shetty@student.edu',  '9900112211', 4),
    (12, 'Tanvi',   NULL,      'Gowda',    '1MS23IS002', 'tanvi.gowda@student.edu',    '9900112212', 4);

-- 6. ATTENDANCE (Weak Entity: composite PK (Student_ID, Course_ID, Attendance_Date))
--    Designed to yield high (>=85%), borderline (75%), and shortage (<75%) cases.
INSERT INTO ATTENDANCE (Student_ID, Course_ID, Attendance_Date, Status) VALUES
    -- Student 1 (Aarav) in BCS501 (5/5 = 100%) and BCS503 (4/5 = 80%)
    (1, 1, '2026-11-02', 'Present'), (1, 1, '2026-11-04', 'Present'), (1, 1, '2026-11-06', 'Present'), (1, 1, '2026-11-09', 'Present'), (1, 1, '2026-11-11', 'Present'),
    (1, 3, '2026-11-03', 'Present'), (1, 3, '2026-11-05', 'Present'), (1, 3, '2026-11-07', 'Absent'),  (1, 3, '2026-11-10', 'Present'), (1, 3, '2026-11-12', 'Present'),
    -- Student 2 (Diya) in BCS501 (4/5 = 80%) and BCS503 (5/5 = 100%)
    (2, 1, '2026-11-02', 'Present'), (2, 1, '2026-11-04', 'Absent'),  (2, 1, '2026-11-06', 'Present'), (2, 1, '2026-11-09', 'Present'), (2, 1, '2026-11-11', 'Present'),
    (2, 3, '2026-11-03', 'Present'), (2, 3, '2026-11-05', 'Present'), (2, 3, '2026-11-07', 'Present'), (2, 3, '2026-11-10', 'Present'), (2, 3, '2026-11-12', 'Present'),
    -- Student 3 (Rohan) in BCS501 (3/5 = 60% shortage!) and BCS503 (3/5 = 60% shortage!)
    (3, 1, '2026-11-02', 'Absent'),  (3, 1, '2026-11-04', 'Present'), (3, 1, '2026-11-06', 'Absent'),  (3, 1, '2026-11-09', 'Present'), (3, 1, '2026-11-11', 'Present'),
    (3, 3, '2026-11-03', 'Present'), (3, 3, '2026-11-05', 'Absent'),  (3, 3, '2026-11-07', 'Absent'),  (3, 3, '2026-11-10', 'Present'), (3, 3, '2026-11-12', 'Present'),
    -- Student 4 (Kavya) in BCS501 (4/5 = 80%) and BCS502 (3/4 = 75%)
    (4, 1, '2026-11-02', 'Present'), (4, 1, '2026-11-04', 'Present'), (4, 1, '2026-11-06', 'Present'), (4, 1, '2026-11-09', 'Absent'),  (4, 1, '2026-11-11', 'Present'),
    (4, 2, '2026-11-02', 'Present'), (4, 2, '2026-11-05', 'Present'), (4, 2, '2026-11-08', 'Absent'),  (4, 2, '2026-11-11', 'Present'),
    -- Student 5 (Siddharth) in BCS502 (4/4 = 100%) and BCS504 (2/4 = 50% shortage!)
    (5, 2, '2026-11-02', 'Present'), (5, 2, '2026-11-05', 'Present'), (5, 2, '2026-11-08', 'Present'), (5, 2, '2026-11-11', 'Present'),
    (5, 4, '2026-11-03', 'Absent'),  (5, 4, '2026-11-06', 'Present'), (5, 4, '2026-11-09', 'Absent'),  (5, 4, '2026-11-12', 'Present'),
    -- Student 6 (Neha) in BCS502 (3/4 = 75%) and BCS504 (4/4 = 100%)
    (6, 2, '2026-11-02', 'Present'), (6, 2, '2026-11-05', 'Absent'),  (6, 2, '2026-11-08', 'Present'), (6, 2, '2026-11-11', 'Present'),
    (6, 4, '2026-11-03', 'Present'), (6, 4, '2026-11-06', 'Present'), (6, 4, '2026-11-09', 'Present'), (6, 4, '2026-11-12', 'Present'),
    -- Student 7 (Arjun) in BCS503 (3/4 = 75%)
    (7, 3, '2026-11-03', 'Present'), (7, 3, '2026-11-05', 'Present'), (7, 3, '2026-11-07', 'Absent'),  (7, 3, '2026-11-10', 'Present'),
    -- Student 8 (Priya) in BCS503 (4/4 = 100%)
    (8, 3, '2026-11-03', 'Present'), (8, 3, '2026-11-05', 'Present'), (8, 3, '2026-11-07', 'Present'), (8, 3, '2026-11-10', 'Present'),
    -- Student 9 (Vivaan) in BCS301 (4/4 = 100%) and BCS302 (3/4 = 75%)
    (9, 5, '2026-11-02', 'Present'), (9, 5, '2026-11-04', 'Present'), (9, 5, '2026-11-06', 'Present'), (9, 5, '2026-11-09', 'Present'),
    (9, 6, '2026-11-03', 'Present'), (9, 6, '2026-11-05', 'Absent'),  (9, 6, '2026-11-07', 'Present'), (9, 6, '2026-11-10', 'Present'),
    -- Student 10 (Ishita) in BCS301 (2/4 = 50% shortage!)
    (10, 5, '2026-11-02', 'Absent'), (10, 5, '2026-11-04', 'Present'), (10, 5, '2026-11-06', 'Absent'), (10, 5, '2026-11-09', 'Present'),
    -- Student 11 (Nikhil) in BIS501 (4/4 = 100%) and BIS502 (3/4 = 75%)
    (11, 7, '2026-11-02', 'Present'), (11, 7, '2026-11-04', 'Present'), (11, 7, '2026-11-06', 'Present'), (11, 7, '2026-11-09', 'Present'),
    (11, 8, '2026-11-03', 'Present'), (11, 8, '2026-11-05', 'Present'), (11, 8, '2026-11-07', 'Absent'),  (11, 8, '2026-11-10', 'Present'),
    -- Student 12 (Tanvi) in BIS501 (3/4 = 75%)
    (12, 7, '2026-11-02', 'Absent'),  (12, 7, '2026-11-04', 'Present'), (12, 7, '2026-11-06', 'Present'), (12, 7, '2026-11-09', 'Present');

-- 7. MARKS (Individual IA1, IA2, IA3, Assignment_Marks; Total_IA_Marks not stored)
INSERT INTO MARKS (Marks_ID, IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks, Student_ID, Course_ID) VALUES
    (1,  26, 28, 25, 18, 1,  1),
    (2,  24, 27, 29, 19, 1,  3),
    (3,  22, 25, 24, 17, 2,  1),
    (4,  29, 28, 30, 20, 2,  3),
    (5,  14, 16, 18, 12, 3,  1),
    (6,  15, 19, 17, 13, 3,  3),
    (7,  25, 24, 27, 18, 4,  1),
    (8,  21, 23, 22, 16, 4,  2),
    (9,  27, 26, 28, 19, 5,  2),
    (10, 18, 20, 16, 14, 5,  4),
    (11, 23, 22, 25, 17, 6,  2),
    (12, 28, 29, 27, 19, 6,  4),
    (13, 20, 22, 24, 15, 7,  3),
    (14, 26, 27, 25, 18, 8,  3),
    (15, 24, 26, 25, 18, 9,  5),
    (16, 22, 20, 24, 16, 9,  6),
    (17, 16, 18, 15, 12, 10, 5),
    (18, 27, 25, 28, 19, 11, 7),
    (19, 25, 26, 24, 17, 11, 8),
    (20, 23, 24, 22, 16, 12, 7);

-- 8. USERS (Demo accounts with real Werkzeug scrypt password hashes)
INSERT INTO USERS (Username, Password_Hash, Role, Related_ID, Account_Status) VALUES
    ('admin@college.edu',
     'scrypt:32768:8:1$gxrbLWxpjUn9iE9o$55565bb33860230c8daf34be37324fc4e9307f109c6d117bcf8a56f045a80a9473aac575a1cbc600a3a22b52d3ce1f21fc9eac447d4a75e33ac5e7415a90ffc8',
     'Admin', NULL, 'Active'),
    ('ananya.rao@college.edu',
     'scrypt:32768:8:1$fcQKd9Uy2YXlBwBB$8b47c77b0617de9b3f4e0a14b6515d93249859c716ece19b2d9d5a6ee44ceae7d55a46afa0d714fecf1e5fc1e275ecea44ed796e713d0da1932c5b789d049021',
     'Faculty', 1, 'Active'),
    ('vikram.kulkarni@college.edu',
     'scrypt:32768:8:1$fcQKd9Uy2YXlBwBB$8b47c77b0617de9b3f4e0a14b6515d93249859c716ece19b2d9d5a6ee44ceae7d55a46afa0d714fecf1e5fc1e275ecea44ed796e713d0da1932c5b789d049021',
     'Faculty', 2, 'Active'),
    ('meera.iyer@college.edu',
     'scrypt:32768:8:1$fcQKd9Uy2YXlBwBB$8b47c77b0617de9b3f4e0a14b6515d93249859c716ece19b2d9d5a6ee44ceae7d55a46afa0d714fecf1e5fc1e275ecea44ed796e713d0da1932c5b789d049021',
     'Faculty', 3, 'Active'),
    ('karthik.hegde@college.edu',
     'scrypt:32768:8:1$fcQKd9Uy2YXlBwBB$8b47c77b0617de9b3f4e0a14b6515d93249859c716ece19b2d9d5a6ee44ceae7d55a46afa0d714fecf1e5fc1e275ecea44ed796e713d0da1932c5b789d049021',
     'Faculty', 4, 'Active'),
    ('sneha.desai@college.edu',
     'scrypt:32768:8:1$fcQKd9Uy2YXlBwBB$8b47c77b0617de9b3f4e0a14b6515d93249859c716ece19b2d9d5a6ee44ceae7d55a46afa0d714fecf1e5fc1e275ecea44ed796e713d0da1932c5b789d049021',
     'Faculty', 5, 'Active'),
    ('1MS23CS001',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 1, 'Active'),
    ('1MS23CS002',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 2, 'Active'),
    ('1MS23CS003',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 3, 'Active'),
    ('1MS23CS004',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 4, 'Active'),
    ('1MS23CS005',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 5, 'Active'),
    ('1MS23IS001',
     'scrypt:32768:8:1$mYgQocLE76BB6Vpq$4d211ad549fd0fef35b8b3e8af55f4f4194b5997926352de8140dda299b79bfc0b0e32eacabdab260e590e9140f9bc7a35d40e1e6f55040a188e959598f51e90',
     'Student', 11, 'Active');

-- Summary counts check
SELECT
    (SELECT COUNT(*) FROM SECTION)    AS sections_count,
    (SELECT COUNT(*) FROM FACULTY)    AS faculty_count,
    (SELECT COUNT(*) FROM COURSE)     AS courses_count,
    (SELECT COUNT(*) FROM STUDENT)    AS students_count,
    (SELECT COUNT(*) FROM ATTENDANCE) AS attendance_count,
    (SELECT COUNT(*) FROM MARKS)      AS marks_count,
    (SELECT COUNT(*) FROM USERS)      AS users_count;
