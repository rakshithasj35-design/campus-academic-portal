import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, StatCard, StatusBadge } from "../../components/UI";

export default function StudentAttendancePercentagePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/attendance/my-percentage")
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err, "Failed to compute attendance percentage.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  const overall = data?.overall || {};
  const courses = data?.courses || [];

  return (
    <div>
      <PageHeader
        title="Attendance Percentage"
        subtitle="Derived percentage calculated dynamically: (Classes Attended / Total Classes Conducted) × 100"
      />
      <AlertBanner type="error" message={error} />

      <div className="stats-grid">
        <StatCard label="Total Classes Conducted" value={overall.Total_Classes ?? 0} />
        <StatCard label="Classes Attended" value={overall.Classes_Attended ?? 0} />
        <StatCard label="Classes Absent" value={overall.Classes_Absent ?? 0} />
        <StatCard
          label="Overall Percentage"
          value={
            overall.Attendance_Percentage !== null && overall.Attendance_Percentage !== undefined
              ? `${overall.Attendance_Percentage}%`
              : "No Records"
          }
        />
      </div>

      <div className="card">
        <h3 className="card-title">Course-wise Attendance Percentage</h3>
        {courses.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No attendance records exist yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Faculty</th>
                  <th>Conducted</th>
                  <th>Attended</th>
                  <th>Absent</th>
                  <th>Percentage</th>
                  <th>Eligibility (&ge;75%)</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.Course_ID}>
                    <td><strong>{c.Course_Code}</strong></td>
                    <td>{c.Course_Name}</td>
                    <td>{c.Faculty_Name}</td>
                    <td>{c.Total_Classes}</td>
                    <td>{c.Classes_Attended}</td>
                    <td>{c.Classes_Absent}</td>
                    <td>
                      {c.Attendance_Percentage !== null ? `${c.Attendance_Percentage}%` : "No Records"}
                    </td>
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
    </div>
  );
}
