import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function AddFacultyPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    Faculty_Name: "",
    Email: "",
    Phone: "",
    Department: "Computer Science and Engineering",
    create_account: true,
    password: "Faculty@123",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/faculty", form);
      navigate("/admin/faculty");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to add faculty."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "680px" }}>
      <PageHeader
        title="Add Faculty"
        subtitle="Register a new faculty member and optionally create their login account"
        actions={<Link to="/admin/faculty" className="btn btn-secondary">Back to Faculty</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Faculty Name *</label>
            <input required value={form.Faculty_Name} onChange={(e) => setForm({ ...form, Faculty_Name: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label>Email (Login Username) *</label>
              <input required type="email" value={form.Email} onChange={(e) => setForm({ ...form, Email: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Phone *</label>
              <input required value={form.Phone} onChange={(e) => setForm({ ...form, Phone: e.target.value })} />
            </div>
          </div>
          <div className="form-field">
            <label>Department *</label>
            <input required value={form.Department} onChange={(e) => setForm({ ...form, Department: e.target.value })} />
          </div>
          <div className="form-field">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                style={{ width: "auto" }}
                checked={form.create_account}
                onChange={(e) => setForm({ ...form, create_account: e.target.checked })}
              />
              Create Faculty login account in USERS
            </label>
          </div>
          {form.create_account && (
            <div className="form-field" style={{ maxWidth: "320px" }}>
              <label>Initial Password *</label>
              <input required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Faculty"}
          </button>
        </form>
      </div>
    </div>
  );
}
