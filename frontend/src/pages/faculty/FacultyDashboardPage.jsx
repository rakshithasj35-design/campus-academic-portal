import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen, CalendarCheck, Users } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, SchemeBanner, StatCard } from "../../components/UI";

export default function FacultyDashboardPage() {
  const [courses, setCourses] = useState([]);
  const [studentsCount, setStudentsCount] = useState(0);
  const [attCount, setAttCount] = useState(0);
  const [marksCount, setMarksCount] = useState(0);
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/courses"),
      api.get("/students"),
      api.get("/attendance"),
      api.get("/marks"),
    ])
      .then(([cRes, sRes, aRes, mRes]) => {
        setCourses(cRes.data?.courses || []);
        setStudentsCount((sRes.data?.students || []).length);
        setAttCount((aRes.data?.attendance || []).length);
        setMarksCount((mRes.data?.marks || []).length);
        setScheme(mRes.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load faculty dashboard.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Faculty Dashboard"
        subtitle="Manage your assigned courses, daily attendance registers, and internal marks"
        actions={
          <>
            <Link to="/faculty/attendance/mark" className="btn btn-primary btn-sm">
              Mark Attendance
            </Link>
            <Link to="/faculty/marks/add" className="btn btn-secondary btn-sm">
              Enter Internal Marks
            </Link>
          </>
        }
      />
      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />

      <div className="stats-grid">
        <StatCard label="Assigned Courses" value={courses.length} icon={<BookOpen size={20} />} />
        <StatCard label="Authorized Students" value={studentsCount} icon={<Users size={20} />} />
        <StatCard label="Attendance Records" value={attCount} icon={<CalendarCheck size={20} />} />
        <StatCard label="Marks Entries" value={marksCount} icon={<Award size={20} />} />
      </div>

      <div className="card">
        <h3 className="card-title">My Assigned Courses</h3>
        {courses.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No courses assigned yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Credits</th>
                  <th>Attendance Students</th>
                  <th>Marks Entries</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.Course_ID}>
                    <td><strong>{c.Course_Code}</strong></td>
                    <td>{c.Course_Name}</td>
                    <td>{c.Credits}</td>
                    <td>{c.Attendance_Students}</td>
                    <td>{c.Marks_Records}</td>
                    <td>
                      <Link to={`/faculty/courses/${c.Course_ID}`} className="btn btn-secondary btn-sm">
                        Course Details
                      </Link>
                    </td>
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
