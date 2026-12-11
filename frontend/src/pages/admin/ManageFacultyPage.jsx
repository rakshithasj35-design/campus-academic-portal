import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, ConfirmModal, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function ManageFacultyPage() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/faculty");
      setFaculty(res.data?.faculty || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load faculty."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/faculty/${deleteTarget.Faculty_ID}`);
      setSuccess(`Deleted faculty member ${deleteTarget.Faculty_Name}.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Cannot delete faculty member."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "Faculty_ID", label: "ID" },
    { key: "Faculty_Name", label: "Faculty Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Department", label: "Department" },
    { key: "Course_Count", label: "Courses Handled" },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Link to={`/admin/faculty/view/${r.Faculty_ID}`} className="btn btn-secondary btn-sm">
            <Eye size={14} /> View
          </Link>
          <Link to={`/admin/faculty/edit/${r.Faculty_ID}`} className="btn btn-secondary btn-sm">
            <Pencil size={14} /> Edit
          </Link>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(r)}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Faculty"
        subtitle="Manage faculty profiles, departments, and course handling assignments"
        actions={<Link to="/admin/faculty/add" className="btn btn-primary"><Plus size={16} /> Add Faculty</Link>}
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={faculty}
          rowKey={(r) => r.Faculty_ID}
          searchableFields={["Faculty_Name", "Email", "Department"]}
          searchPlaceholder="Filter faculty by name, email, department..."
        />
      )}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Faculty Member?"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.Faculty_Name}? Note: MySQL prevents deleting faculty who still handle courses.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
