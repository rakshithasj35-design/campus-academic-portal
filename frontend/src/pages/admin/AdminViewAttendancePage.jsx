import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function AdminViewAttendancePage() {
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/courses").then((res) => setCourses(res.data?.courses || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (courseId) params.course_id = courseId;
    if (status) params.status = status;
    api
      .get("/attendance", { params })
      .then((res) => setRows(res.data?.attendance || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load attendance records.")))
      .finally(() => setLoading(false));
  }, [courseId, status]);

  const columns = [
    { key: "Attendance_Date", label: "Date" },
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course" },
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student Name" },
    { key: "Section_Name", label: "Section", render: (r) => `Sem ${r.Semester} - ${r.Section_Name}` },
    { key: "Status", label: "Status", render: (r) => <StatusBadge status={r.Status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="View Attendance Records"
        subtitle="Inspect weak-entity ATTENDANCE records across all courses and sections"
      />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}-${r.Attendance_Date}`}
          searchableFields={["USN", "Student_Name", "Course_Code", "Course_Name", "Attendance_Date"]}
          searchPlaceholder="Search by USN, student, course, or date..."
          extraToolbar={
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.Course_ID} value={c.Course_ID}>
                    {c.Course_Code} — {c.Course_Name}
                  </option>
                ))}
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                style={{ padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              >
                <option value="">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
          }
        />
      )}
    </div>
  );
}
