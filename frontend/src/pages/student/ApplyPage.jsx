import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import useStudentData from "../../hooks/useStudentData";
import { admissionApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { applicationState } from "../../utils/admission";
import { formatCurrency, formatDate } from "../../utils/format";
import { validateApplication } from "../../utils/validators";
import Icon from "../../components/ui/Icon";
import { Alert, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Field, SelectField, TextField } from "../../components/ui/Field";
import { LoadingButton, PageHeader } from "../../components/ui/Misc";

const QUALIFICATIONS = ["10th / SSC", "12th / HSC", "Diploma", "Bachelor's degree", "Master's degree", "Other"];

function yesterdayISO() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ApplicationForm({ batches, applications, initialBatchId }) {
    const navigate = useNavigate();
    const toast = useToast();
    const { name, email } = useAuth();

    const [form, setForm] = useState({
        batchId: initialBatchId,
        // Name and email come from the logged-in account
        fullName: name || "",
        mobile: "",
        dateOfBirth: "",
        address: "",
        qualification: ""
    });
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const batch = batches.find((b) => b.id === form.batchId) || null;
    const state = applicationState(form.batchId, applications);

    const update = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setErrors((er) => ({ ...er, [field]: undefined }));
    };

    const blocked = state.enrolled
        ? "You are already admitted to a batch, so you cannot apply again."
        : state.active
            ? "You already have a pending application for this batch."
            : "";

    const submit = async (e) => {
        e.preventDefault();

        const found = validateApplication(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        setBusy(true);

        try {
            await admissionApi.apply({
                batchId: form.batchId,
                fullName: form.fullName.trim(),
                mobile: form.mobile.trim(),
                dateOfBirth: form.dateOfBirth,
                address: form.address.trim(),
                qualification: form.qualification.trim()
            });

            toast.success("Application submitted successfully. We will review it shortly.");
            navigate("/student/applications", { replace: true });
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not submit your application."));
            setBusy(false);
        }
    };

    return (
        <div className="apply-layout">
            <form className="card card-pad" onSubmit={submit} noValidate>
                <div className="form-grid">
                    <SelectField className="full" label="Selected Batch" required value={form.batchId}
                        onChange={update("batchId")} error={errors.batchId} disabled={busy}>
                        <option value="">Select a batch</option>
                        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </SelectField>

                    <TextField label="Full Name" required value={form.fullName} onChange={update("fullName")}
                        error={errors.fullName} autoComplete="name" disabled={busy} />

                    <TextField label="Email" type="email" value={email || ""} readOnly disabled
                        hint="From your account" />

                    <TextField label="Mobile Number" required type="tel" value={form.mobile} onChange={update("mobile")}
                        error={errors.mobile} placeholder="9876543210" autoComplete="tel" disabled={busy} />

                    <TextField label="Date of Birth" required type="date" value={form.dateOfBirth}
                        max={yesterdayISO()} onChange={update("dateOfBirth")} error={errors.dateOfBirth} disabled={busy} />

                    <Field className="full" label="Educational Qualification" required error={errors.qualification}>
                        {(aria) => (
                            <>
                                <input className="input" list="qualification-options" value={form.qualification}
                                    onChange={update("qualification")} placeholder="Select or type your highest qualification"
                                    disabled={busy} {...aria} />
                                <datalist id="qualification-options">
                                    {QUALIFICATIONS.map((q) => <option key={q} value={q} />)}
                                </datalist>
                            </>
                        )}
                    </Field>

                    <Field className="full" label="Address" required error={errors.address}>
                        {(aria) => (
                            <textarea className="textarea input" value={form.address} onChange={update("address")}
                                placeholder="House no., street, city, state, PIN" rows={3} disabled={busy} {...aria} />
                        )}
                    </Field>
                </div>

                {blocked && <div style={{ marginTop: 16 }}><Alert type="warning">{blocked}</Alert></div>}

                <div className="row" style={{ justifyContent: "flex-end", marginTop: 20 }}>
                    <Link to="/student/batches" className="btn btn-secondary" style={{ textDecoration: "none" }}>Cancel</Link>
                    <LoadingButton type="submit" loading={busy} disabled={Boolean(blocked) || !form.batchId}>
                        <Icon name="send" size={16} /> Submit Application
                    </LoadingButton>
                </div>
            </form>

            <aside className="card card-pad" aria-label="Batch summary">
                <div className="stat-label">Selected batch</div>
                {batch ? (
                    <>
                        <h3 style={{ margin: "6px 0 14px" }}>{batch.name}</h3>
                        <div className="stat-value">{formatCurrency(batch.fees)}</div>
                        <div className="stat-sub">course fees</div>
                        <div className="divider" style={{ margin: "14px 0" }} />
                        <div className="batch-meta">
                            <div><Icon name="user-check" size={16} /> {batch.facultyName || "Faculty to be announced"}</div>
                            {batch.schedule && <div><Icon name="clock" size={16} /> {batch.schedule}</div>}
                            {batch.startDate && <div><Icon name="calendar" size={16} /> Starts {formatDate(batch.startDate)}</div>}
                            {batch.duration && <div><Icon name="layers" size={16} /> {batch.duration}</div>}
                        </div>
                    </>
                ) : (
                    <p className="muted" style={{ marginTop: 8 }}>Choose a batch to see its details.</p>
                )}
                <div className="divider" style={{ margin: "14px 0" }} />
                <p className="muted" style={{ fontSize: 13 }}>
                    After you apply, the institute reviews your application. If it is approved you become a
                    registered student of the batch. You can track the status under My Applications.
                </p>
            </aside>
        </div>
    );
}

function ApplyPage() {
    const { batchId } = useParams();
    const { loading, error, reload, openBatches: batches, applications } = useStudentData();

    const back = (
        <Link to="/student/batches" className="btn btn-secondary" style={{ textDecoration: "none" }}>
            <Icon name="arrow-left" size={16} /> Back to batches
        </Link>
    );

    // The batch must be one that is currently open for admission
    const selectedOpen = batches.some((b) => b.id === batchId);

    return (
        <div className="page">
            <PageHeader title="Admission Application" subtitle="Fill in your details to apply for admission" actions={back} />

            {loading ? (
                <div className="card"><PageLoader label="Loading..." /></div>
            ) : error ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    {!selectedOpen && (
                        <Alert type="warning">
                            This batch is full, closed for admission or no longer exists. Choose one of the open batches below.
                        </Alert>
                    )}

                    {batches.length === 0 ? (
                        <Alert type="info">No batches are open for admission right now.</Alert>
                    ) : (
                        <ApplicationForm
                            batches={batches}
                            applications={applications}
                            initialBatchId={selectedOpen ? batchId : ""}
                        />
                    )}
                </>
            )}
        </div>
    );
}

export default ApplyPage;
