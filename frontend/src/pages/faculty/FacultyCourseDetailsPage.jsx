import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, StatCard } from "../../components/UI";

export default function FacultyCourseDetailsPage() {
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
      .catch((err) => setError(extractErrorMessage(err, "Cannot load course details.")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Course Details"
        subtitle={course ? `${course.Course_Code} — ${course.Course_Name}` : "Course"}
        actions={
          <>
            <Link to={`/faculty/attendance/mark?courseId=${id}`} className="btn btn-primary btn-sm">
              Mark Attendance
            </Link>
            <Link to="/faculty/courses" className="btn btn-secondary btn-sm">
              Back to My Courses
            </Link>
          </>
        }
      />
      <AlertBanner type="error" message={error} />
      {stats && (
        <div className="stats-grid">
          <StatCard label="Classes Conducted" value={stats.Classes_Held ?? 0} />
          <StatCard label="Students Tracked" value={stats.Attendance_Students ?? 0} />
          <StatCard label="Marks Records" value={stats.Marks_Count ?? 0} />
        </div>
      )}
      {course && (
        <div className="card">
          <h3 className="card-title">Course Metadata</h3>
          <div style={{ display: "grid", gap: "0.45rem" }}>
            <div><strong>Course_Code:</strong> {course.Course_Code}</div>
            <div><strong>Course_Name:</strong> {course.Course_Name}</div>
            <div><strong>Credits:</strong> {course.Credits}</div>
            <div><strong>Department:</strong> {course.Faculty_Department}</div>
            <div><strong>Handled By:</strong> {course.Faculty_Name}</div>
          </div>
        </div>
      )}
    </div>
  );
}
