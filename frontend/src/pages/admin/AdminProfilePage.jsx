import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api, { extractErrorMessage } from "../../services/api";
import { AlertBanner, PageHeader, StatusBadge } from "../../components/UI";

export default function AdminProfilePage() {
  const { user, refreshUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await api.put("/auth/profile", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      await refreshUser();
      setSuccess("Admin password updated securely.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update password."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Admin Profile" subtitle="Administrator account information and password security" />
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Account Summary</h3>
          <div style={{ display: "grid", gap: "0.65rem", fontSize: "0.94rem" }}>
            <div><strong>Username:</strong> {user?.Username}</div>
            <div><strong>Role:</strong> {user?.Role}</div>
            <div><strong>Status:</strong> <StatusBadge status={user?.Account_Status} /></div>
            <div><strong>Created At:</strong> {user?.Created_At}</div>
            <div><strong>Permissions:</strong> Full System &amp; Database Management</div>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Change Password</h3>
          <AlertBanner type="error" message={error} onClose={() => setError("")} />
          <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
          <form onSubmit={handlePasswordChange}>
            <div className="form-field">
              <label>Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>New Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
