import React, { useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader, StatusBadge } from "../../components/UI";

export default function AdminSettingsPage() {
  const [scheme, setScheme] = useState(null);
  const [dbSummary, setDbSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    Promise.all([api.get("/admin/settings"), api.get("/admin/db-summary")])
      .then(([setRes, dbRes]) => {
        setScheme(setRes.data?.ia_scheme);
        setDbSummary(dbRes.data);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load admin settings.")))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await api.put("/admin/settings", {
        ...scheme,
        IA1_Max: Number(scheme.IA1_Max),
        IA2_Max: Number(scheme.IA2_Max),
        IA3_Max: Number(scheme.IA3_Max),
        Assignment_Max: Number(scheme.Assignment_Max),
        Scaled_IA_Max: Number(scheme.Scaled_IA_Max),
      });
      setScheme(res.data?.ia_scheme);
      setSuccess("IA Scheme settings updated in MySQL (IA_SCHEME_CONFIG).");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save settings."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Admin Settings & Database Summary"
        subtitle="Configure Internal Marks limits & formula once officially approved, and inspect live MySQL schema objects"
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid-2">
        {scheme && (
          <div className="card">
            <h3 className="card-title">Configurable Internal Marks Scheme (IA_SCHEME_CONFIG)</h3>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="form-field">
                  <label>IA1 Max Marks</label>
                  <input type="number" min={1} max={200} value={scheme.IA1_Max} onChange={(e) => setScheme({ ...scheme, IA1_Max: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>IA2 Max Marks</label>
                  <input type="number" min={1} max={200} value={scheme.IA2_Max} onChange={(e) => setScheme({ ...scheme, IA2_Max: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>IA3 Max Marks</label>
                  <input type="number" min={1} max={200} value={scheme.IA3_Max} onChange={(e) => setScheme({ ...scheme, IA3_Max: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Assignment Max Marks</label>
                  <input type="number" min={0} max={200} value={scheme.Assignment_Max} onChange={(e) => setScheme({ ...scheme, Assignment_Max: e.target.value })} />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label>Total Calculation Formula</label>
                  <select value={scheme.Formula_Type} onChange={(e) => setScheme({ ...scheme, Formula_Type: e.target.value })}>
                    <option value="PENDING_CONFIRMATION">Pending Faculty Confirmation (Unfinalized)</option>
                    <option value="BEST_TWO_AVG_PLUS_ASSIGNMENT">Best 2 of 3 IA Scaled + Assignment</option>
                    <option value="ALL_THREE_AVG_PLUS_ASSIGNMENT">Average of All 3 IA Scaled + Assignment</option>
                    <option value="SUM_ALL">Direct Sum (IA1 + IA2 + IA3 + Assignment)</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Scaled IA Portion Max</label>
                  <input type="number" min={1} max={200} value={scheme.Scaled_IA_Max} onChange={(e) => setScheme({ ...scheme, Scaled_IA_Max: e.target.value })} />
                </div>
              </div>

              <div className="form-field">
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={Boolean(scheme.Scheme_Confirmed)}
                    onChange={(e) => setScheme({ ...scheme, Scheme_Confirmed: e.target.checked })}
                  />
                  Official IA Scheme Confirmed by Faculty (enables Total_IA_Marks calculation)
                </label>
              </div>

              <div className="form-field">
                <label>Scheme Notes</label>
                <input value={scheme.Scheme_Notes || ""} onChange={(e) => setScheme({ ...scheme, Scheme_Notes: e.target.value })} />
              </div>

              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save IA Scheme Settings"}
              </button>
            </form>
          </div>
        )}

        {dbSummary && (
          <div className="card">
            <h3 className="card-title">Live MySQL Database Summary</h3>
            <p style={{ fontSize: "0.86rem", color: "#475569", marginTop: 0 }}>
              Active triggers ({dbSummary.triggers?.length || 0}) and stored procedures ({dbSummary.procedures?.length || 0}) in <code>student_attendance_management</code>:
            </p>
            <div className="table-wrap" style={{ marginBottom: "1rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>Table</th>
                    <th>Engine</th>
                    <th>Approx Rows</th>
                  </tr>
                </thead>
                <tbody>
                  {(dbSummary.tables || []).map((t) => (
                    <tr key={t.TABLE_NAME}>
                      <td><strong>{t.TABLE_NAME}</strong></td>
                      <td>{t.ENGINE}</td>
                      <td>{t.TABLE_ROWS}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {(dbSummary.triggers || []).map((tr) => (
                <StatusBadge key={tr.Trigger} status={tr.Trigger} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
