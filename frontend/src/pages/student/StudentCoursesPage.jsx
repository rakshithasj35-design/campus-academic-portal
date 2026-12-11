import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/courses")
      .then((res) => setCourses(res.data?.courses || []))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load enrolled courses.")))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "Course_Code", label: "Course Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Credits", label: "Credits" },
    { key: "Faculty_Name", label: "Faculty" },
    { key: "Faculty_Department", label: "Department" },
    {
      key: "actions",
      label: "Details",
      render: (r) => (
        <Link to={`/student/courses/${r.Course_ID}`} className="btn btn-secondary btn-sm">
          Course Details
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="My Courses" subtitle="Courses associated with your attendance and internal marks records" />
      <AlertBanner type="error" message={error} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={courses}
          rowKey={(r) => r.Course_ID}
          searchableFields={["Course_Code", "Course_Name", "Faculty_Name"]}
          emptyTitle="No courses found"
          emptyDescription="You do not have attendance or marks records in any course yet."
        />
      )}
    </div>
  );
}
