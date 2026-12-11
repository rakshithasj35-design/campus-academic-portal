import React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const dashPath = user ? `/${user.Role.toLowerCase()}/dashboard` : null;

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-nav-inner">
          <NavLink to="/" className="brand-mark">
            <span className="brand-icon">
              <GraduationCap size={20} />
            </span>
            <span>Campus Academic Portal</span>
          </NavLink>

          <nav className="public-nav-links">
            <NavLink to="/" end className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`}>
              Home
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`}>
              Contact
            </NavLink>
            {!user ? (
              <>
                <NavLink to="/register" className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`}>
                  Student Register
                </NavLink>
                <NavLink to="/login" className="btn btn-primary btn-sm">
                  Login
                </NavLink>
              </>
            ) : (
              <NavLink to={dashPath} className="btn btn-primary btn-sm">
                Go to {user.Role} Dashboard
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className={isHome ? "public-main-full" : "public-main"}>
        <Outlet />
      </main>

      <footer className="public-footer">
        &copy; 2026 Campus Academic Portal &bull; Student Attendance &amp; Internal Marks Management System
      </footer>
    </div>
  );
}
