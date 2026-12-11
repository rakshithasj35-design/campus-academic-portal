import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function FacultyStudentsPage() {
  const [students, setStudents] = useState([]);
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
      .get("/students", { params: courseId ? { course_id: courseId } : {} })
      .then((res) => setStudents(res.data?.students || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load authorized students.")))
      .finally(() => setLoading(false));
  }, [courseId]);

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Full_Name", label: "Student Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Section", label: "Section", render: (r) => `${r.Department} — Sem ${r.Semester} (${r.Section_Name})` },
  ];

  return (
    <div>
      <PageHeader
        title="View Students"
        subtitle="Students enrolled in or tracked under your assigned courses"
      />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={students}
          rowKey={(r) => r.Student_ID}
          searchableFields={["USN", "Full_Name", "Email", "Department"]}
          searchPlaceholder="Search your students by USN or name..."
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
