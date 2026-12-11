import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, SchemeBanner } from "../../components/UI";

export default function EnterMarksPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [form, setForm] = useState({
    Course_ID: "",
    Student_ID: "",
    IA1_Marks: 0,
    IA2_Marks: 0,
    IA3_Marks: 0,
    Assignment_Marks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    Promise.all([api.get("/courses"), api.get("/students"), api.get("/marks/scheme")])
      .then(([cRes, sRes, scRes]) => {
        const cList = cRes.data?.courses || [];
        const sList = sRes.data?.students || [];
        setCourses(cList);
        setStudents(sList);
        setScheme(scRes.data?.scheme || null);
        setForm((p) => ({
          ...p,
          Course_ID: cList[0] ? String(cList[0].Course_ID) : "",
          Student_ID: sList[0] ? String(sList[0].Student_ID) : "",
        }));
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load form options.")))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await api.post("/marks", {
        Course_ID: Number(form.Course_ID),
        Student_ID: Number(form.Student_ID),
        IA1_Marks: Number(form.IA1_Marks),
        IA2_Marks: Number(form.IA2_Marks),
        IA3_Marks: Number(form.IA3_Marks),
        Assignment_Marks: Number(form.Assignment_Marks),
      });
      setSuccess(res.data?.message || "Internal marks saved successfully.");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save marks."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ maxWidth: "740px" }}>
      <PageHeader
        title="Enter Internal Marks"
        subtitle="Record IA1, IA2, IA3, and Assignment marks separately (validated by MySQL triggers)"
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => navigate("/faculty/marks")}>
            View Student Marks
          </button>
        }
      />
      <SchemeBanner scheme={scheme} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>Assigned Course *</label>
              <select required value={form.Course_ID} onChange={(e) => setForm({ ...form, Course_ID: e.target.value })}>
                {courses.map((c) => (
                  <option key={c.Course_ID} value={c.Course_ID}>
                    {c.Course_Code} — {c.Course_Name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Student *</label>
              <select required value={form.Student_ID} onChange={(e) => setForm({ ...form, Student_ID: e.target.value })}>
                {students.map((s) => (
                  <option key={s.Student_ID} value={s.Student_ID}>
                    {s.USN} — {s.Full_Name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>IA1 Marks (0–{scheme?.IA1_Max ?? 30}) *</label>
              <input required type="number" min={0} max={scheme?.IA1_Max ?? 30} value={form.IA1_Marks} onChange={(e) => setForm({ ...form, IA1_Marks: e.target.value })} />
            </div>
            <div className="form-field">
              <label>IA2 Marks (0–{scheme?.IA2_Max ?? 30}) *</label>
              <input required type="number" min={0} max={scheme?.IA2_Max ?? 30} value={form.IA2_Marks} onChange={(e) => setForm({ ...form, IA2_Marks: e.target.value })} />
            </div>
            <div className="form-field">
              <label>IA3 Marks (0–{scheme?.IA3_Max ?? 30}) *</label>
              <input required type="number" min={0} max={scheme?.IA3_Max ?? 30} value={form.IA3_Marks} onChange={(e) => setForm({ ...form, IA3_Marks: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Assignment Marks (0–{scheme?.Assignment_Max ?? 20}) *</label>
              <input required type="number" min={0} max={scheme?.Assignment_Max ?? 20} value={form.Assignment_Marks} onChange={(e) => setForm({ ...form, Assignment_Marks: e.target.value })} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Internal Marks"}
          </button>
        </form>
      </div>
    </div>
  );
}
