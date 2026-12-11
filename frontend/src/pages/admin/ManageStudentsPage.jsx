import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  ConfirmModal,
  DataTable,
  LoadingState,
  PageHeader,
} from "../../components/UI";

export default function ManageStudentsPage() {
  const [students, setStudents] = useState([]);
  const [sections, setSections] = useState([]);
  const [sectionFilter, setSectionFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stuRes, secRes] = await Promise.all([
        api.get("/students", { params: sectionFilter ? { section_id: sectionFilter } : {} }),
        api.get("/sections"),
      ]);
      setStudents(stuRes.data?.students || []);
      setSections(secRes.data?.sections || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load students."));
    } finally {
      setLoading(false);
    }
  }, [sectionFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/students/${deleteTarget.Student_ID}`);
      setSuccess(`Deleted student ${deleteTarget.Full_Name} (${deleteTarget.USN}).`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Could not delete student."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "USN", label: "USN" },
    { key: "Full_Name", label: "Student Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    {
      key: "Section",
      label: "Section",
      render: (r) => `${r.Department} — Sem ${r.Semester} (${r.Section_Name})`,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Link to={`/admin/students/view/${r.Student_ID}`} className="btn btn-secondary btn-sm" title="View Details">
            <Eye size={14} /> View
          </Link>
          <Link to={`/admin/students/edit/${r.Student_ID}`} className="btn btn-secondary btn-sm" title="Edit">
            <Pencil size={14} /> Edit
          </Link>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setDeleteTarget(r)}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Students"
        subtitle="Create, view, search, edit, and delete student records in MySQL"
        actions={
          <Link to="/admin/students/add" className="btn btn-primary">
            <Plus size={16} /> Add Student
          </Link>
        }
      />

      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={students}
          rowKey={(r) => r.Student_ID}
          searchableFields={["USN", "Full_Name", "Email", "Phone", "Department"]}
          searchPlaceholder="Filter by USN, name, email, department..."
          extraToolbar={
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              style={{ padding: "0.52rem 0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
            >
              <option value="">All Sections</option>
              {sections.map((s) => (
                <option key={s.Section_ID} value={s.Section_ID}>
                  {s.Department} — Sem {s.Semester} (Sec {s.Section_Name})
                </option>
              ))}
            </select>
          }
        />
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Student Record?"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.Full_Name} (${deleteTarget.USN})? This also cascades to their attendance, marks, and login account.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
