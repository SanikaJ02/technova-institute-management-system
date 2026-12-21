
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useIdProblem } from "../../utils/ids";
import { initials } from "../../utils/format";
import LogoutButton from "../common/LogoutButton";
import Icon from "../ui/Icon";
import { Alert } from "../ui/Feedback";
import { NAV_BY_ROLE } from "./navigation";
import "./DashboardLayout.css";
import { BRAND } from "../../config/brand";

function DashboardLayout({ title }) {

    const { email, role, name } = useAuth();
    const location = useLocation();
    const idProblem = useIdProblem();

    const [menuOpen, setMenuOpen] = useState(false);

    const nav = NAV_BY_ROLE[role] || [];

    // Page title comes from the active navigation item
    const active = nav.find((item) =>
        item.end
            ? location.pathname === item.to
            : [item.to, ...(item.also || [])].some((p) => location.pathname.startsWith(p))
    );
    const pageTitle = active?.label || title;

    // Close the mobile drawer after navigating
    useEffect(() => {
        const timer = setTimeout(() => setMenuOpen(false), 0);
        return () => clearTimeout(timer);
    }, [location.pathname]);

    // Close the drawer with Escape
    useEffect(() => {
        if (!menuOpen) return undefined;

        const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
        document.addEventListener("keydown", onKey);

        return () => document.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    return (
        <div className="dashboard-layout">

            {menuOpen && (
                <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} aria-hidden="true" />
            )}

            {/* Sidebar */}
            <aside className={`dashboard-sidebar ${menuOpen ? "open" : ""}`} aria-label="Main navigation">

                <div className="sidebar-brand">
                    <div className="sidebar-logo">{BRAND.initial}</div>
                    <div>
                        <h2>{BRAND.short}</h2>
                        <p>{BRAND.highlight.charAt(0) + BRAND.highlight.slice(1).toLowerCase()}</p>
                    </div>
                </div>

                <h3 className="sidebar-section">{role} PANEL</h3>

                <nav className="sidebar-nav">
                    {nav.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
                        >
                            <Icon name={item.icon} size={19} />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-user">
                    <span className="avatar">{initials(email?.split("@")[0])}</span>
                    <div className="sidebar-user-text">
                        <strong>{role}</strong>
                        <span title={email}>{email}</span>
                    </div>
                </div>

            </aside>

            {/* Main Dashboard Area */}
            <div className="dashboard-main">

                {/* Topbar */}
                <header className="dashboard-header">

                    <div className="header-left">
                        <button
                            type="button"
                            className="icon-btn menu-btn"
                            onClick={() => setMenuOpen(true)}
                            aria-label="Open navigation menu"
                        >
                            <Icon name="menu" />
                        </button>

                        <div>
                            <h2>{pageTitle}</h2>
                            <p>Welcome back, {name || email}</p>
                        </div>
                    </div>

                    <div className="header-right">
                        <span className="role-pill"><Icon name="shield" size={14} /> {role}</span>
                        <LogoutButton />
                    </div>

                </header>

                {/* Page Content */}
                <main className="dashboard-content">

                    {idProblem && (
                        <div style={{ marginBottom: 18 }}>
                            <Alert type="error">
                                <strong>The server is returning record IDs in an unsupported format.</strong>{" "}
                                The backend sent an ObjectId as a JSON object (for example
                                {" "}<code>{"{timestamp, date}"}</code>) instead of a string, so records cannot be
                                updated, deleted or linked from this screen. See "Remaining limitations" in the
                                frontend README.
                            </Alert>
                        </div>
                    )}

                    <Outlet />
                </main>

            </div>

        </div>
    );
}

export default DashboardLayout;
