import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function AddSectionPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    Section_Name: "",
    Semester: 5,
    Department: "Computer Science and Engineering",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/sections", { ...form, Semester: Number(form.Semester) });
      navigate("/admin/sections");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to create section."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "600px" }}>
      <PageHeader
        title="Add Section"
        subtitle="Create a new semester section"
        actions={<Link to="/admin/sections" className="btn btn-secondary">Back to Sections</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>Section Name *</label>
              <input required value={form.Section_Name} onChange={(e) => setForm({ ...form, Section_Name: e.target.value })} placeholder="e.g., C" />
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
            {saving ? "Saving..." : "Save Section"}
          </button>
        </form>
      </div>
    </div>
  );
}
