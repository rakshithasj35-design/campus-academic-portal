import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function FacultyCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/courses")
      .then((res) => setCourses(res.data?.courses || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load assigned courses.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Credits", label: "Credits" },
    { key: "Attendance_Students", label: "Students Tracked" },
    { key: "Marks_Records", label: "Marks Records" },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <Link to={`/faculty/courses/${r.Course_ID}`} className="btn btn-secondary btn-sm">Details</Link>
          <Link to={`/faculty/attendance/mark?courseId=${r.Course_ID}`} className="btn btn-primary btn-sm">Mark Attendance</Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="My Assigned Courses" subtitle="Courses assigned to you via COURSE.Faculty_ID" />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={courses}
          rowKey={(r) => r.Course_ID}
          searchableFields={["Course_Code", "Course_Name"]}
          searchPlaceholder="Filter your courses..."
        />
      )}
    </div>
  );
}
