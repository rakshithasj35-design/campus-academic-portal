import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function AddStudentPage() {
  const navigate = useNavigate();
  const [sections, setSections] = useState([]);
  const [form, setForm] = useState({
    First_Name: "",
    Middle_Name: "",
    Last_Name: "",
    USN: "",
    Email: "",
    Phone: "",
    Section_ID: "",
    create_account: true,
    password: "Student@123",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/sections")
      .then((res) => {
        const list = res.data?.sections || [];
        setSections(list);
        if (list.length > 0) setForm((p) => ({ ...p, Section_ID: String(list[0].Section_ID) }));
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load sections.")));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/students", {
        ...form,
        Middle_Name: form.Middle_Name || null,
        Section_ID: Number(form.Section_ID),
      });
      navigate("/admin/students");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to add student."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "740px" }}>
      <PageHeader
        title="Add Student"
        subtitle="Create a new student record with composite Student_Name fields"
        actions={<Link to="/admin/students" className="btn btn-secondary">Back to Students</Link>}
      />

      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>First Name *</label>
              <input required value={form.First_Name} onChange={(e) => setForm({ ...form, First_Name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Middle Name (Nullable)</label>
              <input value={form.Middle_Name} onChange={(e) => setForm({ ...form, Middle_Name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Last Name *</label>
              <input required value={form.Last_Name} onChange={(e) => setForm({ ...form, Last_Name: e.target.value })} />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>USN (Unique) *</label>
              <input required value={form.USN} onChange={(e) => setForm({ ...form, USN: e.target.value.toUpperCase() })} />
            </div>
            <div className="form-field">
              <label>Section *</label>
              <select required value={form.Section_ID} onChange={(e) => setForm({ ...form, Section_ID: e.target.value })}>
                {sections.map((s) => (
                  <option key={s.Section_ID} value={s.Section_ID}>
                    {s.Department} — Sem {s.Semester} (Sec {s.Section_Name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Email *</label>
              <input required type="email" value={form.Email} onChange={(e) => setForm({ ...form, Email: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Phone *</label>
              <input required value={form.Phone} onChange={(e) => setForm({ ...form, Phone: e.target.value })} />
            </div>
          </div>

          <div className="form-field">
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                style={{ width: "auto" }}
                checked={form.create_account}
                onChange={(e) => setForm({ ...form, create_account: e.target.checked })}
              />
              Create student login account in USERS table (Username = USN)
            </label>
          </div>

          {form.create_account && (
            <div className="form-field" style={{ maxWidth: "320px" }}>
              <label>Initial Password *</label>
              <input
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Student"}
          </button>
        </form>
      </div>
    </div>
  );
}
