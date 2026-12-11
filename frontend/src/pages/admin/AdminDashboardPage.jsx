import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  Layers,
  UserCog,
  Users,
} from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  LoadingState,
  PageHeader,
  SchemeBanner,
  StatCard,
  StatusBadge,
} from "../../components/UI";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/dashboard")
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load dashboard.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  const stats = data?.stats || {};
  const auditLogs = data?.recent_audit_logs || [];

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Real-time overview of sections, students, faculty, courses, attendance, and audit logs"
        actions={
          <>
            <Link to="/admin/students/add" className="btn btn-primary btn-sm">
              + Add Student
            </Link>
            <Link to="/admin/courses/add" className="btn btn-secondary btn-sm">
              + Add Course
            </Link>
          </>
        }
      />

      <AlertBanner type="error" message={error} />
      <SchemeBanner scheme={data?.ia_scheme} />

      <div className="stats-grid">
        <StatCard label="Students" value={stats.total_students ?? 0} icon={<Users size={20} />} />
        <StatCard label="Faculty" value={stats.total_faculty ?? 0} icon={<GraduationCap size={20} />} />
        <StatCard label="Sections" value={stats.total_sections ?? 0} icon={<Layers size={20} />} />
        <StatCard label="Courses" value={stats.total_courses ?? 0} icon={<BookOpen size={20} />} />
        <StatCard label="Attendance Entries" value={stats.total_attendance_records ?? 0} icon={<CalendarCheck size={20} />} />
        <StatCard label="Marks Records" value={stats.total_marks_records ?? 0} icon={<Award size={20} />} />
        <StatCard label="User Accounts" value={stats.total_users ?? 0} icon={<UserCog size={20} />} />
        <StatCard
          label="Attendance Shortage (<75%)"
          value={stats.shortage_cases ?? 0}
          icon={<AlertTriangle size={20} />}
          subtext="Student-course pairs below 75%"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Management Shortcuts</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
            <Link to="/admin/students" className="btn btn-secondary">Manage Students</Link>
            <Link to="/admin/faculty" className="btn btn-secondary">Manage Faculty</Link>
            <Link to="/admin/sections" className="btn btn-secondary">Manage Sections</Link>
            <Link to="/admin/courses" className="btn btn-secondary">Manage Courses</Link>
            <Link to="/admin/reports/attendance" className="btn btn-secondary">Attendance Reports</Link>
            <Link to="/admin/reports/marks" className="btn btn-secondary">Internal Marks Reports</Link>
            <Link to="/admin/users" className="btn btn-secondary">Manage User Accounts</Link>
            <Link to="/admin/settings" className="btn btn-secondary">Admin Settings</Link>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Recent Trigger Audit Logs (AUDIT_LOG)</h3>
          {auditLogs.length === 0 ? (
            <p style={{ color: "#64748b", margin: 0 }}>
              No trigger audit events logged yet. Marking attendance or updating marks will record audit entries automatically.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Table</th>
                    <th>Record</th>
                    <th>By</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.Audit_ID}>
                      <td><StatusBadge status={log.Action_Type} /></td>
                      <td>{log.Table_Name}</td>
                      <td style={{ fontSize: "0.8rem" }}>{log.Record_ID}</td>
                      <td>{log.Action_By}</td>
                      <td style={{ fontSize: "0.8rem" }}>{log.Action_Date}</td>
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
