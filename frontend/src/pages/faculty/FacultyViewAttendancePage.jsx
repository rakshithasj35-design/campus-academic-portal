import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function FacultyViewAttendancePage() {
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/courses").then((res) => setCourses(res.data?.courses || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get("/attendance", { params: courseId ? { course_id: courseId } : {} })
      .then((res) => setRows(res.data?.attendance || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load attendance records.")))
      .finally(() => setLoading(false));
  }, [courseId]);

  const columns = [
    { key: "Attendance_Date", label: "Date" },
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course" },
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Status", label: "Status", render: (r) => <StatusBadge status={r.Status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="View Attendance"
        subtitle="Attendance register for your assigned courses"
        actions={
          <>
            <Link to="/faculty/attendance/mark" className="btn btn-primary btn-sm">Mark Attendance</Link>
            <Link to="/faculty/attendance/update" className="btn btn-secondary btn-sm">Update Attendance</Link>
          </>
        }
      />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}-${r.Attendance_Date}`}
          searchableFields={["USN", "Student_Name", "Course_Code", "Attendance_Date"]}
          searchPlaceholder="Search by USN, student, course, or date..."
          extraToolbar={
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            >
              <option value="">All My Courses</option>
              {courses.map((c) => (
                <option key={c.Course_ID} value={c.Course_ID}>
                  {c.Course_Code} — {c.Course_Name}
                </option>
              ))}
            </select>
          }
        />
      )}
    </div>
  );
}
