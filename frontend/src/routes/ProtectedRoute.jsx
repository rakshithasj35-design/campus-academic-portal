import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LoadingState } from "../components/UI";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: "2rem" }}>
        <LoadingState label="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    const loginPath =
      allowedRoles && allowedRoles.length === 1
        ? `/${allowedRoles[0].toLowerCase()}/login`
        : "/login";
    return <Navigate to={loginPath} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.Role)) {
    return <Navigate to={`/${user.Role.toLowerCase()}/dashboard`} replace />;
  }

  return <Outlet />;
}
