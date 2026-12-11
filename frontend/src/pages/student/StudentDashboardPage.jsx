import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen, CalendarCheck, Layers } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  LoadingState,
  PageHeader,
  SchemeBanner,
  StatCard,
  StatusBadge,
} from "../../components/UI";

export default function StudentDashboardPage() {
  const [student, setStudent] = useState(null);
  const [attSummary, setAttSummary] = useState(null);
  const [marks, setMarks] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/students/me"),
      api.get("/attendance/my-percentage"),
      api.get("/marks/my"),
    ])
      .then(([sRes, aRes, mRes]) => {
        setStudent(sRes.data?.student);
        setAttSummary(aRes.data);
        setMarks(mRes.data?.marks || []);
        setScheme(mRes.data?.scheme || null);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load student dashboard.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  const overallPct = attSummary?.overall?.Attendance_Percentage;
  const courseList = attSummary?.courses || [];

  return (
    <div>
      <PageHeader
        title="Student Dashboard"
        subtitle={
          student
            ? `${student.Full_Name} (${student.USN}) — ${student.Department}, Sem ${student.Semester} Sec ${student.Section_Name}`
            : "Personal academic summary"
        }
        actions={
          <Link to="/student/reports" className="btn btn-primary btn-sm">
            Academic Performance Report
          </Link>
        }
      />

      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={scheme} />

      <div className="stats-grid">
        <StatCard
          label="Overall Attendance %"
          value={overallPct !== null && overallPct !== undefined ? `${overallPct}%` : "N/A"}
          icon={<CalendarCheck size={20} />}
          subtext={`${attSummary?.overall?.Classes_Attended ?? 0} / ${attSummary?.overall?.Total_Classes ?? 0} classes`}
        />
        <StatCard label="Enrolled Courses" value={courseList.length} icon={<BookOpen size={20} />} />
        <StatCard label="Marks Records" value={marks.length} icon={<Award size={20} />} />
        <StatCard
          label="My Section"
          value={student ? `${student.Semester}-${student.Section_Name}` : "—"}
          icon={<Layers size={20} />}
          subtext={student?.Department}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Course Attendance Overview</h3>
          {courseList.length === 0 ? (
            <p style={{ color: "#64748b", margin: 0 }}>No attendance records yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Attended</th>
                    <th>%</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {courseList.map((c) => (
                    <tr key={c.Course_ID}>
                      <td><strong>{c.Course_Code}</strong> — {c.Course_Name}</td>
                      <td>{c.Classes_Attended} / {c.Total_Classes}</td>
                      <td>{c.Attendance_Percentage !== null ? `${c.Attendance_Percentage}%` : "No Records"}</td>
                      <td>
                        <StatusBadge
                          status={
                            c.Attendance_Percentage === null
                              ? "No Records"
                              : Number(c.Attendance_Percentage) >= 75
                              ? "Eligible"
                              : "Shortage (<75%)"
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">Internal Marks Overview</h3>
          {marks.length === 0 ? (
            <p style={{ color: "#64748b", margin: 0 }}>No internal marks entered yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>IA1</th>
                    <th>IA2</th>
                    <th>IA3</th>
                    <th>Assign</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map((m) => (
                    <tr key={m.Marks_ID}>
                      <td><strong>{m.Course_Code}</strong></td>
                      <td>{m.IA1_Marks}</td>
                      <td>{m.IA2_Marks}</td>
                      <td>{m.IA3_Marks}</td>
                      <td>{m.Assignment_Marks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
