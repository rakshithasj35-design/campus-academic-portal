import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function ViewStudentDetailsPage() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/students/${id}`)
      .then((res) => {
        setStudent(res.data?.student);
        setCourses(res.data?.courses || []);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load student details.")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="View Student Details"
        subtitle={student ? `${student.Full_Name} (${student.USN})` : "Student Profile"}
        actions={
          <>
            <Link to={`/admin/students/edit/${id}`} className="btn btn-primary btn-sm">Edit Student</Link>
            <Link to="/admin/students" className="btn btn-secondary btn-sm">Back to List</Link>
          </>
        }
      />

      <AlertBanner type="error" message={error} />

      {student && (
        <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
          <div className="card">
            <h3 className="card-title">Personal Information (Composite Name Components)</h3>
            <div style={{ display: "grid", gap: "0.45rem", fontSize: "0.92rem" }}>
              <div><strong>Student_ID:</strong> {student.Student_ID}</div>
              <div><strong>First_Name:</strong> {student.First_Name}</div>
              <div><strong>Middle_Name:</strong> {student.Middle_Name || "NULL"}</div>
              <div><strong>Last_Name:</strong> {student.Last_Name}</div>
              <div><strong>USN:</strong> {student.USN}</div>
              <div><strong>Email:</strong> {student.Email}</div>
              <div><strong>Phone:</strong> {student.Phone}</div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Section Assignment</h3>
            <div style={{ display: "grid", gap: "0.45rem", fontSize: "0.92rem" }}>
              <div><strong>Department:</strong> {student.Department}</div>
              <div><strong>Semester:</strong> {student.Semester}</div>
              <div><strong>Section:</strong> {student.Section_Name}</div>
              <div><strong>Section_ID (FK):</strong> {student.Section_ID}</div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="card-title">Academic Course Summary (via sp_get_student_academic_info)</h3>
        {courses.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No attendance or marks records exist for this student yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Course</th>
                  <th>Faculty</th>
                  <th>Classes</th>
                  <th>Attended</th>
                  <th>Attendance %</th>
                  <th>IA1</th>
                  <th>IA2</th>
                  <th>IA3</th>
                  <th>Assignment</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.Course_ID}>
                    <td>{c.Course_Code}</td>
                    <td>{c.Course_Name}</td>
                    <td>{c.Faculty_Name}</td>
                    <td>{c.Total_Classes}</td>
                    <td>{c.Classes_Attended}</td>
                    <td>
                      {c.Attendance_Percentage !== null ? (
                        <StatusBadge status={Number(c.Attendance_Percentage) >= 75 ? "Eligible" : "Shortage"} />
                      ) : (
                        "No Records"
                      )}{" "}
                      {c.Attendance_Percentage !== null ? `(${c.Attendance_Percentage}%)` : ""}
                    </td>
                    <td>{c.IA1_Marks ?? "—"}</td>
                    <td>{c.IA2_Marks ?? "—"}</td>
                    <td>{c.IA3_Marks ?? "—"}</td>
                    <td>{c.Assignment_Marks ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
