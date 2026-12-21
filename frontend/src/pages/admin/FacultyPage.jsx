import { useMemo, useState } from "react";
import useAsync from "../../hooks/useAsync";
import { batchApi, facultyApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { validateFaculty, validateTempPassword } from "../../utils/validators";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { TextField } from "../../components/ui/Field";
import { Avatar, Badge, LoadingButton, PageHeader, SearchBox } from "../../components/ui/Misc";

const EMPTY = { name: "", email: "", phone: "", qualification: "", specialization: "", experience: "" };

function FacultyFormModal({ faculty, onClose, onSaved }) {
    const toast = useToast();
    const editing = Boolean(faculty);

    const [form, setForm] = useState(
        editing
            ? {
                name: faculty.name,
                email: faculty.email,
                phone: faculty.phone,
                qualification: faculty.qualification,
                specialization: faculty.specialization,
                experience: String(faculty.experience)
            }
            : EMPTY
    );
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const update = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setErrors((er) => ({ ...er, [field]: undefined }));
    };

    const submit = async (e) => {
        e.preventDefault();

        const found = validateFaculty(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        setBusy(true);

        const payload = {
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            qualification: form.qualification.trim(),
            specialization: form.specialization.trim(),
            experience: Number(form.experience)
        };

        try {
            if (editing) {
                await facultyApi.update(faculty.id, payload);
                toast.success("Faculty details updated");
            } else {
                await facultyApi.create(payload);
                toast.success(`${payload.name} was added as faculty`);
            }

            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not save the faculty member."));
            setBusy(false);
        }
    };

    return (
        <Modal
            title={editing ? "Edit Faculty" : "Add Faculty"}
            subtitle={editing ? "Update the faculty member's details" : "Add a new faculty member"}
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <LoadingButton type="submit" form="faculty-form" loading={busy}>
                        {editing ? "Save Changes" : "Add Faculty"}
                    </LoadingButton>
                </>
            }
        >
            <form id="faculty-form" className="form-grid" onSubmit={submit} noValidate>
                <TextField className="full" label="Full Name" required value={form.name}
                    onChange={update("name")} error={errors.name} placeholder="e.g. Priya Kulkarni" />
                <TextField label="Email" required type="email" value={form.email}
                    onChange={update("email")} error={errors.email} placeholder="faculty@example.com" />
                <TextField label="Phone" required type="tel" value={form.phone}
                    onChange={update("phone")} error={errors.phone} placeholder="9876543210" />
                <TextField label="Qualification" required value={form.qualification}
                    onChange={update("qualification")} error={errors.qualification} placeholder="e.g. M.Tech" />
                <TextField label="Specialization" required value={form.specialization}
                    onChange={update("specialization")} error={errors.specialization} placeholder="e.g. Java Full Stack" />
                <TextField className="full" label="Experience (years)" required type="number" min="0" step="1"
                    value={form.experience} onChange={update("experience")} error={errors.experience} placeholder="0" />
            </form>
        </Modal>
    );
}

/* ---------- Create / reset the faculty login (temporary password) ---------- */
function LoginModal({ faculty, hasLogin, onClose, onSaved }) {
    const toast = useToast();

    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();

        const problem = validateTempPassword(password);
        setError(problem);
        if (problem) return;

        setBusy(true);

        try {
            if (hasLogin) {
                await facultyApi.resetLogin(faculty.id, password);
                toast.success(`New temporary password set for ${faculty.name}`);
            } else {
                await facultyApi.createLogin(faculty.id, password);
                toast.success(`Login created for ${faculty.name}`);
            }

            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not save the login."));
            setBusy(false);
        }
    };

    return (
        <Modal
            title={hasLogin ? "Reset Password" : "Create Login"}
            subtitle={faculty.name}
            size="narrow"
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <LoadingButton type="submit" form="faculty-login-form" loading={busy}>
                        {hasLogin ? "Set Password" : "Create Login"}
                    </LoadingButton>
                </>
            }
        >
            <form id="faculty-login-form" className="stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
                <TextField label="Login email" value={faculty.email} readOnly disabled
                    hint="Faculty sign in with this email on the normal login page." />

                <TextField
                    label="Temporary password"
                    required
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(""); }}
                    error={error}
                    autoComplete="new-password"
                    hint="At least 8 characters. Share it with the faculty member."
                />

                <label className="row" style={{ flexWrap: "nowrap", cursor: "pointer", fontSize: 14 }}>
                    <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
                    <span>Show password</span>
                </label>
            </form>
        </Modal>
    );
}

function FacultyPage() {
    const toast = useToast();

    const { data, loading, error, reload } = useAsync(
        () => Promise.all([facultyApi.list(), batchApi.list(), facultyApi.loginIds()]),
        []
    );

    const [search, setSearch] = useState("");
    const [formFor, setFormFor] = useState(null); // null | "new" | faculty
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [loginFor, setLoginFor] = useState(null);

    const [faculty, batches, loginIds] = data || [[], [], []];
    const withLogin = useMemo(() => new Set(loginIds), [loginIds]);

    // How many batches each faculty member teaches
    const batchCount = useMemo(() => {
        const counts = {};
        batches.forEach((b) => {
            if (b.facultyId) counts[b.facultyId] = (counts[b.facultyId] || 0) + 1;
        });
        return counts;
    }, [batches]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return faculty;

        return faculty.filter((f) =>
            [f.name, f.email, f.phone, f.qualification, f.specialization]
                .some((v) => v.toLowerCase().includes(q))
        );
    }, [faculty, search]);

    const confirmDelete = async () => {
        setDeleting(true);

        try {
            await facultyApi.remove(toDelete.id);
            toast.success(`${toDelete.name} was deleted`);
            setToDelete(null);
            reload();
        } catch (err) {
            // e.g. "Cannot delete faculty assigned to a batch"
            toast.error(getErrorMessage(err, "Could not delete the faculty member."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            header: "Faculty",
            render: (f) => (
                <div className="cell-main">
                    <Avatar name={f.name} />
                    <div style={{ minWidth: 0 }}>
                        <div className="cell-title">{f.name}</div>
                        <div className="cell-sub">{f.email}</div>
                    </div>
                </div>
            )
        },
        { header: "Phone", render: (f) => f.phone },
        { header: "Qualification", render: (f) => f.qualification },
        { header: "Specialization", render: (f) => <Badge tone="primary">{f.specialization}</Badge> },
        { header: "Experience", render: (f) => `${f.experience} yr${f.experience === 1 ? "" : "s"}` },
        {
            header: "Batches",
            render: (f) => {
                const n = batchCount[f.id] || 0;
                return n ? <Badge tone="success">{n} assigned</Badge> : <span className="muted">None</span>;
            }
        },
        {
            header: "Login",
            render: (f) =>
                withLogin.has(f.id)
                    ? <Badge tone="success">Active</Badge>
                    : <Badge tone="neutral">No login</Badge>
        },
        {
            header: "",
            className: "actions",
            render: (f) => (
                <>
                    <button type="button" className="icon-btn"
                        title={withLogin.has(f.id) ? "Reset password" : "Create login"}
                        aria-label={`${withLogin.has(f.id) ? "Reset password for" : "Create login for"} ${f.name}`}
                        disabled={!f.id} onClick={() => setLoginFor(f)}>
                        <Icon name={withLogin.has(f.id) ? "lock" : "user-plus"} size={18} />
                    </button>
                    <button type="button" className="icon-btn" title="Edit faculty" aria-label={`Edit ${f.name}`}
                        disabled={!f.id} onClick={() => setFormFor(f)}>
                        <Icon name="edit" size={18} />
                    </button>
                    <button type="button" className="icon-btn danger" title="Delete faculty" aria-label={`Delete ${f.name}`}
                        disabled={!f.id} onClick={() => setToDelete(f)}>
                        <Icon name="trash" size={18} />
                    </button>
                </>
            )
        }
    ];

    return (
        <div className="page">
            <PageHeader
                title="Faculty"
                subtitle="Manage instructors and their details"
                actions={
                    <button type="button" className="btn btn-primary" onClick={() => setFormFor("new")}>
                        <Icon name="plus" size={18} /> Add Faculty
                    </button>
                }
            />

            <div className="card">
                <div className="toolbar">
                    <SearchBox value={search} onChange={setSearch} placeholder="Search faculty" />
                    <span className="toolbar-spacer" />
                    <span className="muted">{rows.length} member{rows.length === 1 ? "" : "s"}</span>
                </div>

                {loading && !data ? (
                    <PageLoader label="Loading faculty..." />
                ) : error && !data ? (
                    <ErrorState message={error} onRetry={reload} />
                ) : (
                    <DataTable
                        columns={columns}
                        rows={rows}
                        empty={
                            <EmptyState
                                icon="user-check"
                                title={faculty.length === 0 ? "No faculty yet" : "No matching faculty"}
                                message={faculty.length === 0 ? "Add your first faculty member to get started." : "Try a different search."}
                            />
                        }
                    />
                )}
            </div>

            {formFor && (
                <FacultyFormModal
                    faculty={formFor === "new" ? null : formFor}
                    onClose={() => setFormFor(null)}
                    onSaved={() => {
                        setFormFor(null);
                        reload();
                    }}
                />
            )}

            {loginFor && (
                <LoginModal
                    faculty={loginFor}
                    hasLogin={withLogin.has(loginFor.id)}
                    onClose={() => setLoginFor(null)}
                    onSaved={() => {
                        setLoginFor(null);
                        reload();
                    }}
                />
            )}

            {toDelete && (
                <ConfirmDialog
                    title="Delete faculty member?"
                    message={`This permanently removes ${toDelete.name} and their login account. Faculty assigned to a batch cannot be deleted.`}
                    confirmLabel="Delete"
                    danger
                    busy={deleting}
                    onConfirm={confirmDelete}
                    onCancel={() => setToDelete(null)}
                />
            )}
        </div>
    );
}

export default FacultyPage;
