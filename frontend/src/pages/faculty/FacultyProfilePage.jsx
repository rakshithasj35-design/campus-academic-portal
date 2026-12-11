import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function FacultyProfilePage() {
  const { refreshUser } = useAuth();
  const [faculty, setFaculty] = useState(null);
  const [form, setForm] = useState({ Faculty_Name: "", Email: "", Phone: "" });
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/faculty/me")
      .then((res) => {
        const f = res.data?.faculty;
        setFaculty(f);
        setForm({ Faculty_Name: f.Faculty_Name, Email: f.Email, Phone: f.Phone });
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load faculty profile.")))
      .finally(() => setLoading(false));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api.put("/auth/profile", {
        faculty_name: form.Faculty_Name,
        email: form.Email,
        phone: form.Phone,
      });
      await refreshUser();
      setSuccess("Faculty profile updated successfully.");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not update profile."));
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (pwForm.new_password !== pwForm.confirm_password) {
      setError("New passwords do not match.");
      return;
    }
    try {
      await api.put("/auth/profile", {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setSuccess("Password changed securely.");
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setError(extractErrorMessage(err, "Password update failed."));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Faculty Profile" subtitle="Manage your contact details and account security" />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Personal Details</h3>
          {faculty && (
            <p style={{ color: "#64748b", fontSize: "0.88rem", marginTop: 0 }}>
              Faculty_ID: {faculty.Faculty_ID} &bull; Department: {faculty.Department}
            </p>
          )}
          <form onSubmit={handleProfileSave}>
            <div className="form-field">
              <label>Faculty Name</label>
              <input required value={form.Faculty_Name} onChange={(e) => setForm({ ...form, Faculty_Name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input required type="email" value={form.Email} onChange={(e) => setForm({ ...form, Email: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Phone</label>
              <input required value={form.Phone} onChange={(e) => setForm({ ...form, Phone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Save Profile</button>
          </form>
        </div>

        <div className="card">
          <h3 className="card-title">Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="form-field">
              <label>Current Password</label>
              <input type="password" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} />
            </div>
            <div className="form-field">
              <label>New Password</label>
              <input type="password" required minLength={6} value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Confirm New Password</label>
              <input type="password" required minLength={6} value={pwForm.confirm_password} onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
