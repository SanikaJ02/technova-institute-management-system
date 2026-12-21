
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { authApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { roleHome } from "../../components/layout/navigation";
import { validateRegistration } from "../../utils/validators";
import "./Login.css";
import "./Register.css";
import { BRAND } from "../../config/brand";

// Student account registration. Anyone can create a STUDENT login account
// (POST /auth/register). No Student ID is needed: the academic student record
// is created later, when an admission application is approved.
function Register() {
    const navigate = useNavigate();
    const toast = useToast();
    const { isAuthenticated, role } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirm: ""
    });
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (isAuthenticated) {
        return <Navigate to={roleHome(role)} replace />;
    }

    const update = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setErrors((er) => ({ ...er, [field]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const found = validateRegistration(form);
        setErrors(found);

        if (Object.keys(found).length > 0) return;

        setLoading(true);

        try {
            await authApi.registerStudent({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password
            });

            toast.success("Account created. You can sign in now.");
            navigate("/login", { replace: true });
        }
        catch (err) {
            setError(getErrorMessage(err, "Registration failed. Please try again."));
        }
        finally {
            setLoading(false);
        }
    };

    const field = (name, label, type = "text", extra = {}) => (
        <div className="form-group">
            <label htmlFor={`reg-${name}`}>{label}</label>
            <input
                id={`reg-${name}`}
                type={type}
                value={form[name]}
                onChange={update(name)}
                aria-invalid={errors[name] ? true : undefined}
                {...extra}
            />
            {errors[name] && <span className="field-error">{errors[name]}</span>}
        </div>
    );

    return (
        <div className="register-page">
            <div className="register-card">

                <div className="mobile-brand" style={{ display: "block" }}>
                    {BRAND.short} {BRAND.highlight}
                </div>

                <span className="login-tag">STUDENT REGISTRATION</span>
                <h2>Create your account</h2>
                <p className="login-description">
                    Register to explore our training batches and apply for admission online.
                </p>

                <form className="login-form" onSubmit={handleSubmit} noValidate>

                    {field("name", "Full Name", "text", { placeholder: "Your name", autoComplete: "name" })}
                    {field("email", "Email Address", "email", { placeholder: "you@example.com", autoComplete: "username" })}
                    {field("password", "Password", "password", { placeholder: "At least 8 characters", autoComplete: "new-password" })}
                    {field("confirm", "Confirm Password", "password", { placeholder: "Repeat your password", autoComplete: "new-password" })}

                    {error && <div className="login-error" role="alert">{error}</div>}

                    <button type="submit" className="login-button" disabled={loading}>
                        {loading ? "Creating account..." : "Create Account"}
                    </button>
                </form>

                <div className="login-bottom">
                    Already registered? <Link to="/login">Sign in</Link>
                </div>

            </div>
        </div>
    );
}

export default Register;
