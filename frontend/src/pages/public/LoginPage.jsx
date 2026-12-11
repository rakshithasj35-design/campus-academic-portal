import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpenCheck, GraduationCap, ShieldCheck } from "lucide-react";
import { PageHeader } from "../../components/UI";

const PORTAL_OPTIONS = [
  {
    role: "Admin Login",
    to: "/admin/login",
    description: "System administration, student & faculty records, courses, and reports.",
    icon: ShieldCheck,
    themeClass: "portal-card-admin",
    btnClass: "btn-primary",
  },
  {
    role: "Faculty Login",
    to: "/faculty/login",
    description: "Manage assigned courses, mark daily attendance, and enter internal marks.",
    icon: BookOpenCheck,
    themeClass: "portal-card-faculty",
    btnClass: "btn-faculty",
  },
  {
    role: "Student Login",
    to: "/student/login",
    description: "View your section, attendance percentages, IA scores, and performance report.",
    icon: GraduationCap,
    themeClass: "portal-card-student",
    btnClass: "btn-student",
  },
];

export default function LoginPage() {
  return (
    <div className="role-select-wrap">
      <div style={{ width: "100%", maxWidth: "980px" }}>
        <PageHeader
          title="Select Your Portal to Sign In"
          subtitle="Choose your role to open the dedicated Campus Academic Portal login page"
        />

        <div className="grid-3">
          {PORTAL_OPTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.to} className={`card portal-select-card ${item.themeClass}`}>
                <div className="portal-card-icon">
                  <Icon size={24} />
                </div>
                <h3 style={{ fontSize: "1.18rem", marginBottom: "0.5rem" }}>{item.role}</h3>
                <p style={{ color: "#475569", fontSize: "0.92rem", margin: "0 0 1.35rem", flex: 1 }}>
                  {item.description}
                </p>
                <Link to={item.to} className={`btn ${item.btnClass}`} style={{ width: "100%" }}>
                  {item.role} <ArrowRight size={16} />
                </Link>
              </div>
            );
          })}
        </div>

        <div style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.92rem", color: "#475569" }}>
          New student?{" "}
          <Link to="/register" style={{ color: "#2563eb", fontWeight: 600 }}>
            Complete Student Registration
          </Link>
        </div>
      </div>
    </div>
  );
}
