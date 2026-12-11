import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../services/api";
import { AlertBanner } from "../../components/UI";

export default function StudentLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [usn, setUsn] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedIn = await login(usn, password, "Student");
      navigate(`/${loggedIn.Role.toLowerCase()}/dashboard`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Student login failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrap">
      <div className="login-card-container">
        <div className="card login-card login-theme-student">
          <div className="login-role-header">
            <span className="login-role-badge badge-student">
              <GraduationCap size={16} /> Student Portal
            </span>
            <h1>Student Login</h1>
            <p className="page-subtitle">Sign in to access your student portal.</p>
          </div>

          <AlertBanner type="error" message={error} onClose={() => setError("")} />

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Student USN</label>
              <input
                required
                value={usn}
                onChange={(e) => setUsn(e.target.value.toUpperCase())}
                placeholder="Enter your University Seat Number (USN)"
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
              <Link to="/forgot-password" className="login-link-student">
                Forgot Password?
              </Link>
              <Link to="/register" className="login-link-student">
                Student Registration
              </Link>
            </div>
            <button type="submit" className="btn btn-student" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </button>
            <div style={{ textAlign: "center", marginTop: "0.95rem" }}>
              <Link to="/login" className="login-link-muted" style={{ fontSize: "0.84rem" }}>
                Switch Portal
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
