import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { roleHome } from "../components/layout/navigation";
import Icon from "../components/ui/Icon";

function ErrorScreen({ code, title, message }) {
    const { isAuthenticated, role } = useAuth();

    return (
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
            <div className="card card-pad" style={{ maxWidth: 440, textAlign: "center" }}>
                <div className="state-box" style={{ padding: "12px 0" }}>
                    <div className="state-icon"><Icon name="alert-circle" size={26} /></div>
                    <div className="muted" style={{ fontWeight: 700, letterSpacing: 2 }}>{code}</div>
                    <h3>{title}</h3>
                    <p>{message}</p>
                    <Link
                        className="btn btn-primary"
                        style={{ marginTop: 10, textDecoration: "none" }}
                        to={isAuthenticated ? roleHome(role) : "/login"}
                    >
                        {isAuthenticated ? "Go to my dashboard" : "Go to sign in"}
                    </Link>
                </div>
            </div>
        </div>
    );
}

export const Unauthorized = () => (
    <ErrorScreen
        code="403"
        title="Access denied"
        message="Your account does not have permission to open this page."
    />
);

export const NotFound = () => (
    <ErrorScreen
        code="404"
        title="Page not found"
        message="The page you are looking for does not exist or has been moved."
    />
);
