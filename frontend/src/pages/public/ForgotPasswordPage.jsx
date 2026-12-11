import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { AlertBanner, LoadingState, PageHeader } from "../../components/UI";

export default function ForgotPasswordPage() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/auth/forgot-password-info")
      .then((res) => setInfo(res.data))
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading recovery policy..." />;

  return (
    <div style={{ maxWidth: "640px", margin: "0 auto" }}>
      <PageHeader
        title="Password Recovery Policy"
        subtitle="Safe administrative password reset procedure"
      />

      <div className="card">
        <AlertBanner
          type="warning"
          message={
            info?.message ||
            "Email-based automated password reset is not configured in this local academic setup."
          }
        />

        <h3 className="card-title">How to Reset Your Password Safely</h3>
        <ol style={{ color: "#475569", paddingLeft: "1.25rem", marginBottom: "1.25rem" }}>
          {(info?.instructions || []).map((step, idx) => (
            <li key={idx} style={{ marginBottom: "0.45rem" }}>
              {step}
            </li>
          ))}
        </ol>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <Link to="/login" className="btn btn-primary">
            Back to Login
          </Link>
          <Link to="/contact" className="btn btn-secondary">
            Contact Admin Desk
          </Link>
        </div>
      </div>
    </div>
  );
}
