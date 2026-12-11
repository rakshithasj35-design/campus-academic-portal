import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function EditFacultyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get(`/faculty/${id}`)
      .then((res) => {
        const f = res.data?.faculty;
        setForm({
          Faculty_Name: f.Faculty_Name || "",
          Email: f.Email || "",
          Phone: f.Phone || "",
          Department: f.Department || "",
        });
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load faculty.")));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.put(`/faculty/${id}`, form);
      navigate("/admin/faculty");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update faculty."));
    } finally {
      setSaving(false);
    }
  };

  if (!form && !error) return <LoadingState />;

  return (
    <div style={{ maxWidth: "680px" }}>
      <PageHeader
        title="Edit Faculty"
        subtitle={`Update faculty record #${id}`}
        actions={<Link to="/admin/faculty" className="btn btn-secondary">Back to Faculty</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        {form && (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Faculty Name *</label>
              <input required value={form.Faculty_Name} onChange={(e) => setForm({ ...form, Faculty_Name: e.target.value })} />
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
              <label>Department *</label>
              <input required value={form.Department} onChange={(e) => setForm({ ...form, Department: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Update Faculty"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
