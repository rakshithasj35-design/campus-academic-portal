import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function EditStudentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sections, setSections] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/students/${id}`), api.get("/sections")])
      .then(([stuRes, secRes]) => {
        const s = stuRes.data?.student;
        setSections(secRes.data?.sections || []);
        setForm({
          First_Name: s.First_Name || "",
          Middle_Name: s.Middle_Name || "",
          Last_Name: s.Last_Name || "",
          USN: s.USN || "",
          Email: s.Email || "",
          Phone: s.Phone || "",
          Section_ID: String(s.Section_ID || ""),
        });
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load student.")));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.put(`/students/${id}`, {
        ...form,
        Middle_Name: form.Middle_Name || null,
        Section_ID: Number(form.Section_ID),
      });
      navigate("/admin/students");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update student."));
    } finally {
      setSaving(false);
    }
  };

  if (!form && !error) return <LoadingState />;

  return (
    <div style={{ maxWidth: "740px" }}>
      <PageHeader
        title="Edit Student"
        subtitle={`Update student profile #${id}`}
        actions={<Link to="/admin/students" className="btn btn-secondary">Back to Students</Link>}
      />

      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        {form && (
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
                <label>USN *</label>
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

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Update Student"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
