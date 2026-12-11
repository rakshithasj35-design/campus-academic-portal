import React from "react";
import { PageHeader } from "../../components/UI";

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About Project"
        subtitle="Academic DBMS Mini-Project Architecture, ER Modeling, and Technology Stack"
      />

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Six Core ER Entities Preserved</h3>
          <ul style={{ paddingLeft: "1.2rem", color: "#475569", margin: 0 }}>
            <li><strong>SECTION</strong>: Section_ID (PK), Section_Name, Semester, Department.</li>
            <li>
              <strong>STUDENT</strong>: Student_ID (PK), composite <em>Student_Name</em> stored as
              First_Name, Middle_Name (nullable), and Last_Name, USN (Unique), Email, Phone, Section_ID (FK).
            </li>
            <li>
              <strong>ATTENDANCE (Weak Entity)</strong>: Composite PK (Student_ID, Course_ID, Attendance_Date),
              Status, and derived Attendance_Percentage (not stored).
            </li>
            <li>
              <strong>MARKS</strong>: Marks_ID (PK), IA1_Marks, IA2_Marks, IA3_Marks, Assignment_Marks,
              Student_ID (FK), Course_ID (FK), and derived Total_IA_Marks (configurable).
            </li>
            <li><strong>COURSE</strong>: Course_ID (PK), Course_Code (Unique), Course_Name, Credits, Faculty_ID (FK).</li>
            <li><strong>FACULTY</strong>: Faculty_ID (PK), Faculty_Name, Email, Phone, Department.</li>
          </ul>
        </div>

        <div className="card">
          <h3 className="card-title">Three-Tier Technology Stack &amp; DBMS Concepts</h3>
          <ul style={{ paddingLeft: "1.2rem", color: "#475569", margin: 0 }}>
            <li><strong>Presentation Layer</strong>: React.js, React Router (separate URLs per feature), Axios, CSS3.</li>
            <li><strong>Application Layer</strong>: Python Flask REST API with Werkzeug password hashing, session auth, and parameterized SQL.</li>
            <li><strong>Data Layer</strong>: MySQL 8.0 with 3NF normalization, foreign keys, CHECK constraints, secondary indexes, triggers, stored procedures, cursors, and ACID transactions.</li>
            <li><strong>SDG Alignment</strong>: Supports <em>SDG 9: Industry, Innovation and Infrastructure</em> through resilient digital academic infrastructure.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
