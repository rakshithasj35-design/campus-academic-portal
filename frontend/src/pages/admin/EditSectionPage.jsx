import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function EditSectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get(`/sections/${id}`)
      .then((res) => {
        const s = res.data?.section;
        setForm({
          Section_Name: s.Section_Name || "",
          Semester: s.Semester || 1,
          Department: s.Department || "",
        });
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load section.")));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.put(`/sections/${id}`, { ...form, Semester: Number(form.Semester) });
      navigate("/admin/sections");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update section."));
    } finally {
      setSaving(false);
    }
  };

  if (!form && !error) return <LoadingState />;

  return (
    <div style={{ maxWidth: "600px" }}>
      <PageHeader
        title="Edit Section"
        subtitle={`Update section #${id}`}
        actions={<Link to="/admin/sections" className="btn btn-secondary">Back to Sections</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        {form && (
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label>Section Name *</label>
                <input required value={form.Section_Name} onChange={(e) => setForm({ ...form, Section_Name: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Semester (1–8) *</label>
                <input required type="number" min={1} max={8} value={form.Semester} onChange={(e) => setForm({ ...form, Semester: e.target.value })} />
              </div>
            </div>
            <div className="form-field">
              <label>Department *</label>
              <input required value={form.Department} onChange={(e) => setForm({ ...form, Department: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Update Section"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
