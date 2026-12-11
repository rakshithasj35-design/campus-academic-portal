import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, StatCard } from "../../components/UI";

export default function ViewCourseDetailsPage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/courses/${id}`)
      .then((res) => {
        setCourse(res.data?.course);
        setStats(res.data?.stats);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load course details.")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="View Course Details"
        subtitle={course ? `${course.Course_Code} — ${course.Course_Name}` : "Course"}
        actions={
          <>
            <Link to={`/admin/courses/edit/${id}`} className="btn btn-primary btn-sm">Edit Course</Link>
            <Link to="/admin/courses" className="btn btn-secondary btn-sm">Back to Courses</Link>
          </>
        }
      />
      <AlertBanner type="error" message={error} />
      {stats && (
        <div className="stats-grid">
          <StatCard label="Classes Held" value={stats.Classes_Held ?? 0} />
          <StatCard label="Students with Attendance" value={stats.Attendance_Students ?? 0} />
          <StatCard label="Marks Records" value={stats.Marks_Count ?? 0} />
        </div>
      )}
      {course && (
        <div className="card">
          <h3 className="card-title">Course &amp; Faculty Handler</h3>
          <div style={{ display: "grid", gap: "0.45rem" }}>
            <div><strong>Course_ID:</strong> {course.Course_ID}</div>
            <div><strong>Course_Code:</strong> {course.Course_Code}</div>
            <div><strong>Course_Name:</strong> {course.Course_Name}</div>
            <div><strong>Credits:</strong> {course.Credits}</div>
            <div><strong>Faculty_Name:</strong> {course.Faculty_Name}</div>
            <div><strong>Faculty Email:</strong> {course.Faculty_Email}</div>
            <div><strong>Department:</strong> {course.Faculty_Department}</div>
          </div>
        </div>
      )}
    </div>
  );
}
