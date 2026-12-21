
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRole }) {

    const { token, role } = useAuth();
    const location = useLocation();

    // Check whether the user is logged in
    if (!token) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    // Check whether the user has the required role
    // (the backend enforces the same rules - this only avoids showing pages
    // that would fail with 403)
    if (allowedRole && role !== allowedRole) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
