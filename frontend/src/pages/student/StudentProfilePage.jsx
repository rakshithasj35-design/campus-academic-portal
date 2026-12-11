import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function StudentProfilePage() {
  const { refreshUser } = useAuth();
  const [student, setStudent] = useState(null);
  const [contact, setContact] = useState({ email: "", phone: "" });
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/students/me")
      .then((res) => {
        const s = res.data?.student;
        setStudent(s);
        setContact({ email: s.Email || "", phone: s.Phone || "" });
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load profile.")))
      .finally(() => setLoading(false));
  }, []);

  const handleContactUpdate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api.put("/auth/profile", contact);
      await refreshUser();
      setSuccess("Contact information updated successfully.");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not update contact information."));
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
      setSuccess("Password updated successfully.");
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setError(extractErrorMessage(err, "Password update failed."));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Student Profile" subtitle="Update your permitted contact details and account password" />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Update Contact Details</h3>
          {student && (
            <p style={{ color: "#64748b", fontSize: "0.88rem", marginTop: 0 }}>
              Name: <strong>{student.Full_Name}</strong> &bull; USN: <strong>{student.USN}</strong>
            </p>
          )}
          <form onSubmit={handleContactUpdate}>
            <div className="form-field">
              <label>Email</label>
              <input required type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Phone</label>
              <input required value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Save Contact Info</button>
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
