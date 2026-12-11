import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpenCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../services/api";
import { AlertBanner } from "../../components/UI";

export default function FacultyLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password, "Faculty");
      navigate(`/${loggedIn.Role.toLowerCase()}/dashboard`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Faculty login failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrap">
      <div className="login-card-container">
        <div className="card login-card login-theme-faculty">
          <div className="login-role-header">
            <span className="login-role-badge badge-faculty">
              <BookOpenCheck size={16} /> Faculty Portal
            </span>
            <h1>Faculty Login</h1>
            <p className="page-subtitle">Sign in to access your faculty portal.</p>
          </div>

          <AlertBanner type="error" message={error} onClose={() => setError("")} />

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Faculty Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your institutional faculty email"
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
              <Link to="/forgot-password" className="login-link-faculty">
                Forgot Password?
              </Link>
              <Link to="/login" className="login-link-muted">
                Switch Portal
              </Link>
            </div>
            <button type="submit" className="btn btn-faculty" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
