import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../services/api";
import { AlertBanner } from "../../components/UI";

export default function AdminLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedIn = await login(username, password, "Admin");
      navigate(`/${loggedIn.Role.toLowerCase()}/dashboard`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Admin login failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrap">
      <div className="login-card-container">
        <div className="card login-card login-theme-admin">
          <div className="login-role-header">
            <span className="login-role-badge badge-admin">
              <ShieldCheck size={16} /> Administrator Portal
            </span>
            <h1>Admin Login</h1>
            <p className="page-subtitle">Sign in to access your administrative portal.</p>
          </div>

          <AlertBanner type="error" message={error} onClose={() => setError("")} />

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Admin Email / Username</label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter administrator email or username"
              />
            </div>
            <div className="form-field">
              <label>Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>
            <div className="login-links-row">
              <Link to="/forgot-password" className="login-link-admin">
                Forgot Password?
              </Link>
              <Link to="/login" className="login-link-muted">
                Switch Portal
              </Link>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
