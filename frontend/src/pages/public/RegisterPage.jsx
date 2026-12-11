import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [sections, setSections] = useState([]);
  const [loadingSections, setLoadingSections] = useState(true);
  const [form, setForm] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    usn: "",
    email: "",
    phone: "",
    section_id: "",
    password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoadingSections(true);
    api
      .get("/sections/public")
      .then((res) => {
        const list = res.data?.sections || [];
        setSections(list);
      })
      .catch(() => setError("Unable to load academic sections from the server."))
      .finally(() => setLoadingSections(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/auth/register", {
        first_name: form.first_name,
        middle_name: form.middle_name || null,
        last_name: form.last_name,
        usn: form.usn,
        email: form.email,
        phone: form.phone,
        section_id: Number(form.section_id),
        password: form.password,
      });
      setSuccess(res.data?.message || "Registration successful! Redirecting to login...");
      setTimeout(() => navigate("/student/login"), 1600);
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto" }}>
      <PageHeader
        title="Student Registration"
        subtitle="Create your student profile and login account (composite Student_Name stored as First, Middle, Last)"
      />

      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        <AlertBanner type="success" message={success} />

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>First Name *</label>
              <input
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                placeholder="e.g., Meenakshi"
              />
            </div>
            <div className="form-field">
              <label>Middle Name (Optional)</label>
              <input
                value={form.middle_name}
                onChange={(e) => setForm({ ...form, middle_name: e.target.value })}
                placeholder="Leave blank if none"
              />
            </div>
            <div className="form-field">
              <label>Last Name *</label>
              <input
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                placeholder="e.g., Rao"
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>USN (Login Username) *</label>
              <input
                required
                value={form.usn}
                onChange={(e) => setForm({ ...form, usn: e.target.value.toUpperCase() })}
                placeholder="e.g., 1MS23CS025"
              />
            </div>
            <div className="form-field">
              <label>Section *</label>
              <select
                required
                value={form.section_id}
                onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                disabled={loadingSections || sections.length === 0}
              >
                <option value="" disabled>
                  {loadingSections
                    ? "Loading sections..."
                    : sections.length === 0
                      ? "No sections available"
                      : "Select a section"}
                </option>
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
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@student.edu"
              />
            </div>
            <div className="form-field">
              <label>Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9900112233"
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Password (min 6 chars) *</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Confirm Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.5rem" }}>
            <Link to="/student/login" style={{ color: "#4f46e5", fontSize: "0.9rem", fontWeight: 600 }}>
              Already registered? Student Sign in
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Registering..." : "Create Student Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
