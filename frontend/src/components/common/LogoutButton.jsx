
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Icon from "../ui/Icon";

function LogoutButton({ className = "btn btn-secondary btn-sm" }) {

    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleLogout = () => {

        // Clear logged-in user details
        logout();

        // Redirect to Login page
        navigate("/login", { replace: true });
    };

    return (
        <button type="button" className={className} onClick={handleLogout} aria-label="Logout">
            <Icon name="log-out" size={16} />
            <span className="logout-label">Logout</span>
        </button>
    );
}

export default LogoutButton;
