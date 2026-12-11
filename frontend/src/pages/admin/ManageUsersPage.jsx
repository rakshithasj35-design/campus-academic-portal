import React, { useCallback, useEffect, useState } from "react";
import api, { extractErrorMessage } from "../../services/api";
import {
  AlertBanner,
  ConfirmModal,
  DataTable,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/UI";

export default function ManageUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data?.users || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load user accounts."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleStatusToggle = async (u, nextStatus) => {
    setError("");
    setSuccess("");
    try {
      await api.put(`/admin/users/${u.User_ID}`, { Account_Status: nextStatus });
      setSuccess(`Updated ${u.Username} status to ${nextStatus}.`);
      await loadUsers();
    } catch (err) {
      setError(extractErrorMessage(err, "Could not update status."));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    setError("");
    try {
      await api.put(`/admin/users/${resetTarget.User_ID}`, { New_Password: newPassword });
      setSuccess(`Password reset securely for ${resetTarget.Username}.`);
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      setError(extractErrorMessage(err, "Password reset failed."));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/admin/users/${deleteTarget.User_ID}`);
      setSuccess(`Deleted user account ${deleteTarget.Username}.`);
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      setError(extractErrorMessage(err, "Could not delete user."));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: "User_ID", label: "User ID" },
    { key: "Username", label: "Username" },
    { key: "Display_Name", label: "Name" },
    { key: "Role", label: "Role" },
    { key: "Account_Status", label: "Status", render: (r) => <StatusBadge status={r.Account_Status} /> },
    { key: "Created_At", label: "Created" },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setResetTarget(r);
              setNewPassword("");
            }}
          >
            Reset Password
          </button>
          {r.Account_Status === "Active" ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleStatusToggle(r, "Locked")}
            >
              Lock
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleStatusToggle(r, "Active")}
            >
              Activate
            </button>
          )}
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(r)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage User Accounts"
        subtitle="Manage login accounts, lock/activate statuses, and execute safe administrative password resets"
      />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess("")} />
      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          rows={users}
          rowKey={(r) => r.User_ID}
          searchableFields={["Username", "Display_Name", "Role", "Account_Status"]}
          searchPlaceholder="Search accounts by username, name, role..."
        />
      )}

      {resetTarget && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ marginBottom: "0.5rem" }}>Reset Password: {resetTarget.Username}</h3>
            <form onSubmit={handleResetPassword}>
              <div className="form-field">
                <label>New Temporary Password (min 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setResetTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? "Saving..." : "Set Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User Account?"
        message={deleteTarget ? `Delete login account for ${deleteTarget.Username}?` : ""}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
