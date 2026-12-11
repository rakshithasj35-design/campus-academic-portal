import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, ConfirmModal, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function ManageSectionsPage() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/sections");
      setSections(res.data?.sections || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load sections."));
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
      await api.delete(`/sections/${deleteTarget.Section_ID}`);
      setSuccess(`Deleted section ${deleteTarget.Section_Name} (Sem ${deleteTarget.Semester}).`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Cannot delete section."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "Section_ID", label: "ID" },
    { key: "Section_Name", label: "Section Name" },
    { key: "Semester", label: "Semester" },
    { key: "Department", label: "Department" },
    { key: "Student_Count", label: "Students Enrolled" },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Link to={`/admin/sections/edit/${r.Section_ID}`} className="btn btn-secondary btn-sm">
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
        title="Manage Sections"
        subtitle="Manage academic sections, semesters, and department groupings"
        actions={<Link to="/admin/sections/add" className="btn btn-primary"><Plus size={16} /> Add Section</Link>}
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={sections}
          rowKey={(r) => r.Section_ID}
          searchableFields={["Section_Name", "Department"]}
          searchPlaceholder="Search sections by name or department..."
        />
      )}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Section?"
        message={
          deleteTarget
            ? `Delete Section ${deleteTarget.Section_Name} (Sem ${deleteTarget.Semester})? Deletion is blocked if students belong to it.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
