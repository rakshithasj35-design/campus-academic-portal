import React, { useCallback, useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, ConfirmModal, DataTable, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function UpdateAttendancePage() {
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/courses").then((res) => setCourses(res.data?.courses || [])).catch(() => {});
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/attendance", { params: courseId ? { course_id: courseId } : {} });
      setRows(res.data?.attendance || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load attendance."));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const toggleStatus = async (row) => {
    const nextStatus = row.Status === "Present" ? "Absent" : "Present";
    setError("");
    setSuccess("");
    try {
      await api.put("/attendance", {
        Student_ID: row.Student_ID,
        Course_ID: row.Course_ID,
        Attendance_Date: row.Attendance_Date,
        Status: nextStatus,
      });
      setSuccess(`Updated ${row.USN} (${row.Attendance_Date}) to ${nextStatus}.`);
      await loadRows();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update attendance."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    try {
      await api.delete("/attendance", {
        data: {
          Student_ID: deleteTarget.Student_ID,
          Course_ID: deleteTarget.Course_ID,
          Attendance_Date: deleteTarget.Attendance_Date,
        },
      });
      setSuccess(`Deleted attendance entry for ${deleteTarget.USN} on ${deleteTarget.Attendance_Date}.`);
      setDeleteTarget(null);
      await loadRows();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete attendance entry."));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: "Attendance_Date", label: "Date" },
    { key: "Course_Code", label: "Code" },
    { key: "USN", label: "USN" },
    { key: "Student_Name", label: "Student" },
    { key: "Status", label: "Current Status", render: (r) => <StatusBadge status={r.Status} /> },
    {
      key: "actions",
      label: "Update / Delete",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleStatus(r)}>
            Toggle to {r.Status === "Present" ? "Absent" : "Present"}
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(r)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Update Attendance"
        subtitle="Modify or remove attendance entries for your assigned courses (deletions are logged in AUDIT_LOG)"
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => `${r.Student_ID}-${r.Course_ID}-${r.Attendance_Date}`}
          searchableFields={["USN", "Student_Name", "Course_Code", "Attendance_Date"]}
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
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Attendance Record?"
        message={
          deleteTarget
            ? `Delete attendance for ${deleteTarget.Student_Name} (${deleteTarget.USN}) on ${deleteTarget.Attendance_Date}?`
            : ""
        }
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
