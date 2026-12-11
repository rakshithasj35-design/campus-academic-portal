import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function EditCoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [facultyList, setFacultyList] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/courses/${id}`), api.get("/faculty")])
      .then(([cRes, fRes]) => {
        const c = cRes.data?.course;
        setFacultyList(fRes.data?.faculty || []);
        setForm({
          Course_Code: c.Course_Code || "",
          Course_Name: c.Course_Name || "",
          Credits: c.Credits || 4,
          Faculty_ID: String(c.Faculty_ID || ""),
        });
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load course.")));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.put(`/courses/${id}`, {
        ...form,
        Credits: Number(form.Credits),
        Faculty_ID: Number(form.Faculty_ID),
      });
      navigate("/admin/courses");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update course."));
    } finally {
      setSaving(false);
    }
  };

  if (!form && !error) return <LoadingState />;

  return (
    <div style={{ maxWidth: "640px" }}>
      <PageHeader
        title="Edit Course"
        subtitle={`Update course #${id}`}
        actions={<Link to="/admin/courses" className="btn btn-secondary">Back to Courses</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        {form && (
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label>Course Code *</label>
                <input required value={form.Course_Code} onChange={(e) => setForm({ ...form, Course_Code: e.target.value.toUpperCase() })} />
              </div>
              <div className="form-field">
                <label>Credits (1–10) *</label>
                <input required type="number" min={1} max={10} value={form.Credits} onChange={(e) => setForm({ ...form, Credits: e.target.value })} />
              </div>
            </div>
            <div className="form-field">
              <label>Course Name *</label>
              <input required value={form.Course_Name} onChange={(e) => setForm({ ...form, Course_Name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Assigned Faculty *</label>
              <select required value={form.Faculty_ID} onChange={(e) => setForm({ ...form, Faculty_ID: e.target.value })}>
                {facultyList.map((f) => (
                  <option key={f.Faculty_ID} value={f.Faculty_ID}>
                    {f.Faculty_Name} ({f.Department})
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Update Course"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
