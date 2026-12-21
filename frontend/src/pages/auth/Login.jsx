
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Login.css";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { roleHome } from "../../components/layout/navigation";
import { BRAND } from "../../config/brand";

function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { login, isAuthenticated, role: currentRole, sessionMessage, clearSessionMessage } = useAuth();

    // Already signed in -> go straight to the dashboard
    if (isAuthenticated) {
        return <Navigate to={roleHome(currentRole)} replace />;
    }

    const handleLogin = async (event) => {
        event.preventDefault();

        setError("");
        clearSessionMessage();
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email: email.trim(),
                password
            });

            const { token, email: userEmail, role, name } = response.data;

            if (role === "ADMIN") {
                login({ token, email: userEmail, role, name });
                navigate("/admin");
            }
            else if (role === "FACULTY") {
                login({ token, email: userEmail, role, name });
                navigate("/faculty");
            }
            else if (role === "STUDENT") {
                login({ token, email: userEmail, role, name });
                navigate("/student");
            }
            else {
                setError("Invalid user role.");
            }
        }
        catch (err) {
            setError(
                getErrorMessage(err, "Login failed. Please check your credentials.")
            );
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">

            <div className="login-left">
                <div className="brand">
                    <div className="brand-icon">{BRAND.initial}</div>
                    <span>
                        {BRAND.short}{" "}
                        <span className="brand-highlight">{BRAND.highlight}</span>
                    </span>
                </div>

                <div className="welcome-content">
                    <span className="welcome-tag">WELCOME TO {BRAND.short}</span>

                    <h1>
                        Empowering Skills.
                        <span> Building Careers.</span>
                    </h1>

                    <p>
                        A dedicated training institute focused on practical
                        learning, technical excellence and career development.
                        Manage your learning journey through one centralized
                        platform.
                    </p>

                    <div className="feature-list">
                        <div>✓ Industry-oriented Training Programs</div>
                        <div>✓ Expert Faculty & Batch Management</div>
                        <div>✓ Student Attendance & Fee Tracking</div>
                    </div>
                </div>

                <p className="left-footer">
                    {BRAND.name} © 2026
                    <br />
                    {BRAND.tagline}
                </p>
            </div>

            <div className="login-right">
                <div className="login-card">

                    <div className="mobile-brand">
                        {BRAND.short} {BRAND.highlight}
                    </div>

                    <span className="login-tag">WELCOME BACK</span>

                    <h2>Sign in to your account</h2>

                    <p className="login-description">
                        Enter your credentials to access your dashboard.
                    </p>

                    <form className="login-form" onSubmit={handleLogin}>

                        <div className="form-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                autoComplete="username"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        {sessionMessage && !error && (
                            <div className="login-error" role="status">
                                {sessionMessage}
                            </div>
                        )}

                        {error && (
                            <div className="login-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={loading}
                        >
                            {loading ? "Signing In..." : "Sign In"}
                            {!loading && <span>→</span>}
                        </button>

                    </form>

                    <div className="login-bottom">
                        Secure access for Admin, Faculty and Students
                        <br />
                        New student? <Link to="/register">Create your account</Link>
                    </div>

                </div>
            </div>

        </div>
    );
}

export default Login;
