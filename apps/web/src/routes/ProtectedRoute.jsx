import { Navigate, Outlet, useLocation } from "react-router-dom";
import Spinner from "../components/common/Spinner.jsx";
import { ROLE_DASHBOARD_PATH } from "../constants/domain.js";
import useAuth from "../hooks/useAuth.js";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath = ROLE_DASHBOARD_PATH[user.role] || "/";
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
