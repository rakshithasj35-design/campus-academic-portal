import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, SchemeBanner } from "../../components/UI";

export default function UpdateMarksPage() {
  const { id } = useParams();
  const [records, setRecords] = useState([]);
  const [scheme, setScheme] = useState(null);
  const [selectedId, setSelectedId] = useState(id || "");
  const [form, setForm] = useState({ IA1_Marks: 0, IA2_Marks: 0, IA3_Marks: 0, Assignment_Marks: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/marks")
      .then((res) => {
        const list = res.data?.marks || [];
        setRecords(list);
        setScheme(res.data?.scheme || null);
        const chosen = list.find((r) => String(r.Marks_ID) === String(id)) || list[0];
        if (chosen) {
          setSelectedId(String(chosen.Marks_ID));
          setForm({
            IA1_Marks: chosen.IA1_Marks,
            IA2_Marks: chosen.IA2_Marks,
            IA3_Marks: chosen.IA3_Marks,
            Assignment_Marks: chosen.Assignment_Marks,
          });
        }
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load marks records.")))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSelect = (marksId) => {
    setSelectedId(marksId);
    const chosen = records.find((r) => String(r.Marks_ID) === String(marksId));
    if (chosen) {
      setForm({
        IA1_Marks: chosen.IA1_Marks,
        IA2_Marks: chosen.IA2_Marks,
        IA3_Marks: chosen.IA3_Marks,
        Assignment_Marks: chosen.Assignment_Marks,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await api.put(`/marks/${selectedId}`, {
        IA1_Marks: Number(form.IA1_Marks),
        IA2_Marks: Number(form.IA2_Marks),
        IA3_Marks: Number(form.IA3_Marks),
        Assignment_Marks: Number(form.Assignment_Marks),
      });
      setSuccess(res.data?.message || "Marks updated and logged in AUDIT_LOG.");
      const updated = res.data?.marks;
      if (updated) {
        setRecords((prev) =>
          prev.map((r) => (r.Marks_ID === updated.Marks_ID ? updated : r))
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update marks."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div style={{ maxWidth: "740px" }}>
      <PageHeader
        title="Update Internal Marks"
        subtitle="Edit existing IA1, IA2, IA3, or Assignment marks (old & new values logged automatically)"
      />
      <SchemeBanner scheme={scheme} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="card">
        {records.length === 0 ? (
          <p style={{ color: "#64748b", margin: 0 }}>No marks records available to update yet.</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Select Student &amp; Course Record</label>
              <select value={selectedId} onChange={(e) => handleSelect(e.target.value)}>
                {records.map((r) => (
                  <option key={r.Marks_ID} value={r.Marks_ID}>
                    {r.Course_Code} — {r.USN} ({r.Student_Name})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label>IA1 Marks (0–{scheme?.IA1_Max ?? 30})</label>
                <input required type="number" min={0} max={scheme?.IA1_Max ?? 30} value={form.IA1_Marks} onChange={(e) => setForm({ ...form, IA1_Marks: e.target.value })} />
              </div>
              <div className="form-field">
                <label>IA2 Marks (0–{scheme?.IA2_Max ?? 30})</label>
                <input required type="number" min={0} max={scheme?.IA2_Max ?? 30} value={form.IA2_Marks} onChange={(e) => setForm({ ...form, IA2_Marks: e.target.value })} />
              </div>
              <div className="form-field">
                <label>IA3 Marks (0–{scheme?.IA3_Max ?? 30})</label>
                <input required type="number" min={0} max={scheme?.IA3_Max ?? 30} value={form.IA3_Marks} onChange={(e) => setForm({ ...form, IA3_Marks: e.target.value })} />
              </div>
              <div className="form-field">
                <label>Assignment Marks (0–{scheme?.Assignment_Max ?? 20})</label>
                <input required type="number" min={0} max={scheme?.Assignment_Max ?? 20} value={form.Assignment_Marks} onChange={(e) => setForm({ ...form, Assignment_Marks: e.target.value })} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Updating..." : "Update Internal Marks"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
