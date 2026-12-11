import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function MarkAttendancePage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [courseId, setCourseId] = useState(searchParams.get("courseId") || "");
  const [sectionId, setSectionId] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    Promise.all([api.get("/courses"), api.get("/sections")])
      .then(([cRes, sRes]) => {
        const cList = cRes.data?.courses || [];
        const sList = sRes.data?.sections || [];
        setCourses(cList);
        setSections(sList);
        if (!courseId && cList.length > 0) setCourseId(String(cList[0].Course_ID));
        if (sList.length > 0) setSectionId(String(sList[0].Section_ID));
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load setup data.")))
      .finally(() => setLoading(false));
  }, [courseId]);

  useEffect(() => {
    if (!sectionId) return;
    api
      .get("/students", { params: { section_id: sectionId } })
      .then((res) => {
        const list = res.data?.students || [];
        setStudents(list);
        const init = {};
        list.forEach((s) => {
          init[s.Student_ID] = "Present";
        });
        setStatuses(init);
      })
      .catch((err) => setError(extractErrorMessage(err, "Could not load section students.")));
  }, [sectionId]);

  const setAll = (val) => {
    const next = {};
    students.forEach((s) => {
      next[s.Student_ID] = val;
    });
    setStatuses(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (students.length === 0) {
      setError("No authorized students in the selected section to mark.");
      return;
    }
    setSaving(true);
    try {
      const records = students.map((s) => ({
        Student_ID: s.Student_ID,
        Status: statuses[s.Student_ID] || "Present",
      }));
      const res = await api.post("/attendance/mark", {
        Course_ID: Number(courseId),
        Attendance_Date: attDate,
        records,
      });
      setSuccess(res.data?.message || "Attendance marked successfully.");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to mark attendance."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Mark Attendance"
        subtitle="Record daily attendance for an assigned course (validated and audited by MySQL triggers)"
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>Assigned Course *</label>
              <select required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                {courses.map((c) => (
                  <option key={c.Course_ID} value={c.Course_ID}>
                    {c.Course_Code} — {c.Course_Name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Section *</label>
              <select required value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                {sections.map((s) => (
                  <option key={s.Section_ID} value={s.Section_ID}>
                    {s.Department} — Sem {s.Semester} (Sec {s.Section_Name})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Attendance Date *</label>
              <input required type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("Present")}>
              Mark All Present
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("Absent")}>
              Mark All Absent
            </button>
          </div>

          {students.length === 0 ? (
            <p style={{ color: "#64748b" }}>No authorized students found for this section.</p>
          ) : (
            <div className="table-wrap" style={{ marginBottom: "1rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>USN</th>
                    <th>Student Name</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.Student_ID}>
                      <td><strong>{s.USN}</strong></td>
                      <td>{s.Full_Name}</td>
                      <td>
                        <select
                          value={statuses[s.Student_ID] || "Present"}
                          onChange={(e) =>
                            setStatuses((prev) => ({ ...prev, [s.Student_ID]: e.target.value }))
                          }
                          style={{ padding: "0.4rem 0.65rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        >
                          <option value="Present">Present</option>
                          <option value="Absent">Absent</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={saving || students.length === 0}>
            {saving ? "Saving to MySQL..." : "Submit Attendance"}
          </button>
        </form>
      </div>
    </div>
  );
}
