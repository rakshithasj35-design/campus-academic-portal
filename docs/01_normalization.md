# Database Normalization (UNF → 1NF → 2NF → 3NF)

This document demonstrates step-by-step normalization from an **Unnormalized Form (UNF)** academic register using actual attributes of the **Student Attendance and Internal Marks Management System**, verifying that the final relational schema is normalized to **Third Normal Form (3NF)**.

---

## 1. Unnormalized Form (UNF)

In a manual college register or spreadsheet, a single flat sheet mixes section info, student info, composite student names, multiple courses, repeated attendance dates, and internal assessment marks:

`ACADEMIC_REGISTER(Section_ID, Section_Name, Semester, Department, Student_ID, Student_Name, USN, Email, Phone, {Course_ID, Course_Code, Course_Name, Credits, Faculty_ID, Faculty_Name, Faculty_Email, Faculty_Phone, Faculty_Dept, {Attendance_Date, Status}, Marks_ID, IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks})`

### Problems in UNF
- **Repeating groups**: `{Course_ID, ...}` repeats per student, and `{Attendance_Date, Status}` repeats per student-course pair.
- **Non-atomic composite attribute**: `Student_Name` combines `First_Name`, `Middle_Name`, and `Last_Name` into one cell.
- **Insert, Update, and Delete anomalies**: Adding a new faculty member or section requires creating dummy student records; changing a faculty phone number requires updating every student attendance row; deleting a student removes course/faculty metadata.

---

## 2. First Normal Form (1NF)

**Rules for 1NF**:
1. Eliminate all repeating groups.
2. Every attribute must hold atomic (single-valued) values.
3. Identify a primary key.

**Transformations Applied**:
- Decompose the composite attribute `Student_Name` into atomic columns: `First_Name`, `Middle_Name` (nullable), and `Last_Name`.
- Flatten repeating course/attendance entries so each row has a composite key `(Student_ID, Course_ID, Attendance_Date)`:

`ACADEMIC_1NF(Student_ID, Course_ID, Attendance_Date, First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID, Section_Name, Semester, Department, Course_Code, Course_Name, Credits, Faculty_ID, Faculty_Name, Faculty_Email, Faculty_Phone, Faculty_Dept, Status, Marks_ID, IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks)`

Every column is now atomic, satisfying **1NF**.

---

## 3. Second Normal Form (2NF)

**Rule for 2NF**: Must be in 1NF, and **no non-prime attribute may depend on only a proper subset of a composite primary key** (no partial dependencies).

### Functional Dependencies in `ACADEMIC_1NF`
- `(Student_ID, Course_ID, Attendance_Date) → Status` (full key dependency)
- `(Student_ID, Course_ID) → Marks_ID, IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks` *(partial dependency on `{Student_ID, Course_ID}`)*
- `Student_ID → First_Name, Middle_Name, Last_Name, USN, Email, Phone, Section_ID, Section_Name, Semester, Department` *(partial dependency on `Student_ID`)*
- `Course_ID → Course_Code, Course_Name, Credits, Faculty_ID, Faculty_Name, Faculty_Email, Faculty_Phone, Faculty_Dept` *(partial dependency on `Course_ID`)*

### Decomposition into 2NF Relations
1. **ATTENDANCE** (`<u>Student_ID, Course_ID, Attendance_Date</u>`, `Status`)
2. **MARKS** (`<u>Marks_ID</u>`, `IA1_Marks`, `IA2_Marks`, `IA3_Marks`, `Assignment_Marks`, `Student_ID`, `Course_ID`) with candidate key `(Student_ID, Course_ID)`
3. **STUDENT_WITH_SECTION** (`<u>Student_ID</u>`, `First_Name`, `Middle_Name`, `Last_Name`, `USN`, `Email`, `Phone`, `Section_ID`, `Section_Name`, `Semester`, `Department`)
4. **COURSE_WITH_FACULTY** (`<u>Course_ID</u>`, `Course_Code`, `Course_Name`, `Credits`, `Faculty_ID`, `Faculty_Name`, `Faculty_Email`, `Faculty_Phone`, `Faculty_Dept`)

All partial dependencies are eliminated, satisfying **2NF**.

---

## 4. Third Normal Form (3NF)

**Rule for 3NF**: Must be in 2NF, and **no non-prime attribute may be transitively dependent on a primary key** (i.e., if `X → Y` and `Y → Z` where `Y` is not a candidate key, decompose).

### Transitive Dependencies Found in 2NF
1. In **STUDENT_WITH_SECTION**:
   - `Student_ID → Section_ID` and `Section_ID → Section_Name, Semester, Department`
   - `Section_Name`, `Semester`, and `Department` depend transitively on `Student_ID` via `Section_ID`.
2. In **COURSE_WITH_FACULTY**:
   - `Course_ID → Faculty_ID` and `Faculty_ID → Faculty_Name, Faculty_Email, Faculty_Phone, Faculty_Dept`
   - Faculty contact details and department depend transitively on `Course_ID` via `Faculty_ID`.

### Decomposition into Final 3NF Schema (Preserving All 6 Core Entities)

1. **`SECTION`** (`<u>Section_ID</u>`, `Section_Name`, `Semester`, `Department`)
2. **`FACULTY`** (`<u>Faculty_ID</u>`, `Faculty_Name`, `Email`, `Phone`, `Department`)
3. **`STUDENT`** (`<u>Student_ID</u>`, `First_Name`, `Middle_Name`, `Last_Name`, `USN`, `Email`, `Phone`, `Section_ID` [FK → `SECTION`])
4. **`COURSE`** (`<u>Course_ID</u>`, `Course_Code`, `Course_Name`, `Credits`, `Faculty_ID` [FK → `FACULTY`])
5. **`ATTENDANCE`** (`<u>Student_ID</u>` [FK → `STUDENT`], `<u>Course_ID</u>` [FK → `COURSE`], `<u>Attendance_Date</u>`, `Status`) — *Weak entity; derived `Attendance_Percentage` is computed, not stored.*
6. **`MARKS`** (`<u>Marks_ID</u>`, `IA1_Marks`, `IA2_Marks`, `IA3_Marks`, `Assignment_Marks`, `Student_ID` [FK → `STUDENT`], `Course_ID` [FK → `COURSE`]) — *Derived `Total_IA_Marks` is computed, not stored.*

*(Technical supporting tables `USERS`, `AUDIT_LOG`, and `IA_SCHEME_CONFIG` are likewise in 3NF and kept cleanly separated from the 6 domain entities.)*
