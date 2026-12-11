import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, ConfirmModal, DataTable, LoadingState, PageHeader } from "../../components/UI";

export default function ManageCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/courses");
      setCourses(res.data?.courses || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load courses."));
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
      await api.delete(`/courses/${deleteTarget.Course_ID}`);
      setSuccess(`Deleted course ${deleteTarget.Course_Code} — ${deleteTarget.Course_Name}.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Cannot delete course."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "Course_Code", label: "Code" },
    { key: "Course_Name", label: "Course Name" },
    { key: "Credits", label: "Credits" },
    { key: "Faculty_Name", label: "Assigned Faculty" },
    { key: "Attendance_Students", label: "Att. Students" },
    { key: "Marks_Records", label: "Marks Entries" },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Link to={`/admin/courses/view/${r.Course_ID}`} className="btn btn-secondary btn-sm">
            <Eye size={14} /> View
          </Link>
          <Link to={`/admin/courses/edit/${r.Course_ID}`} className="btn btn-secondary btn-sm">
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
        title="Manage Courses"
        subtitle="Manage courses, credits, and faculty course assignments"
        actions={<Link to="/admin/courses/add" className="btn btn-primary"><Plus size={16} /> Add Course</Link>}
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={courses}
          rowKey={(r) => r.Course_ID}
          searchableFields={["Course_Code", "Course_Name", "Faculty_Name"]}
          searchPlaceholder="Filter courses by code, title, or faculty..."
        />
      )}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Course?"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.Course_Code} (${deleteTarget.Course_Name})? Linked attendance and marks rows will cascade.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
