import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Route guard for screens that only make sense to an administrator.
 *
 * An employee who reaches one by URL is sent to the dashboard instead of being
 * shown an admin screen whose every request the API refuses (which surfaced as
 * "Could not load the roster" or "Employee not found"). While the session is
 * still resolving nothing is decided, so an admin's deep link is never
 * bounced.
 */
const AdminOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (user && user.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
};

export default AdminOnly;
