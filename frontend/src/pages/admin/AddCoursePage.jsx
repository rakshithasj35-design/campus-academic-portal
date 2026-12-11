import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader } from "../../components/UI";

export default function AddCoursePage() {
  const navigate = useNavigate();
  const [facultyList, setFacultyList] = useState([]);
  const [form, setForm] = useState({
    Course_Code: "",
    Course_Name: "",
    Credits: 4,
    Faculty_ID: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/faculty")
      .then((res) => {
        const list = res.data?.faculty || [];
        setFacultyList(list);
        if (list.length > 0) setForm((p) => ({ ...p, Faculty_ID: String(list[0].Faculty_ID) }));
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load faculty list.")));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/courses", {
        ...form,
        Credits: Number(form.Credits),
        Faculty_ID: Number(form.Faculty_ID),
      });
      navigate("/admin/courses");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to create course."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "640px" }}>
      <PageHeader
        title="Add Course"
        subtitle="Create a new course and assign a faculty handler"
        actions={<Link to="/admin/courses" className="btn btn-secondary">Back to Courses</Link>}
      />
      <div className="card">
        <AlertBanner type="error" message={error} onClose={() => setError("")} />
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>Course Code (Unique) *</label>
              <input required value={form.Course_Code} onChange={(e) => setForm({ ...form, Course_Code: e.target.value.toUpperCase() })} placeholder="e.g., BCS505" />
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
            <label>Assign Faculty *</label>
            <select required value={form.Faculty_ID} onChange={(e) => setForm({ ...form, Faculty_ID: e.target.value })}>
              {facultyList.map((f) => (
                <option key={f.Faculty_ID} value={f.Faculty_ID}>
                  {f.Faculty_Name} ({f.Department})
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Course"}
          </button>
        </form>
      </div>
    </div>
  );
}
