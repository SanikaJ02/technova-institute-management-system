import { useMemo, useState } from "react";
import useAsync from "../../hooks/useAsync";
import { admissionApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { formatCurrency, formatDate } from "../../utils/format";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Field } from "../../components/ui/Field";
import { AdmissionStatusBadge, Avatar, LoadingButton, PageHeader, SearchBox, StatCard } from "../../components/ui/Misc";

/* ---------- Reject with optional remarks ---------- */
function RejectModal({ application, onClose, onDone }) {
    const toast = useToast();
    const [remarks, setRemarks] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();

        if (remarks.length > 500) {
            setError("Remarks must not exceed 500 characters");
            return;
        }

        setBusy(true);

        try {
            await admissionApi.reject(application.id, remarks.trim());
            toast.success(`Application of ${application.fullName} was rejected`);
            onDone();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not reject the application."));
            setBusy(false);
        }
    };

    return (
        <Modal title="Reject application" subtitle={`${application.fullName} · ${application.batchName}`}
            size="narrow" onClose={onClose} busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
                    <LoadingButton type="submit" form="reject-form" loading={busy} className="btn btn-danger">Reject</LoadingButton>
                </>
            }>
            <form id="reject-form" onSubmit={submit} noValidate>
                <Field label="Remarks (optional)" error={error} hint="The student can see this message.">
                    {(aria) => (
                        <textarea className="input textarea" rows={4} value={remarks}
                            onChange={(e) => { setRemarks(e.target.value); setError(""); }}
                            placeholder="Reason for rejection" {...aria} />
                    )}
                </Field>
            </form>
        </Modal>
    );
}

/* ---------- Full application details ---------- */
function DetailsModal({ application, onClose, onApprove, onReject }) {
    const a = application;

    return (
        <Modal title="Application details" subtitle={`Submitted ${a.submittedAt ? formatDate(a.submittedAt) : "—"}`}
            size="wide" onClose={onClose}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
                    {a.status === "PENDING" && (
                        <>
                            <button type="button" className="btn btn-danger" onClick={() => onReject(a)}>
                                <Icon name="x-circle" size={16} /> Reject
                            </button>
                            <button type="button" className="btn btn-primary" onClick={() => onApprove(a)}>
                                <Icon name="check-circle" size={16} /> Approve
                            </button>
                        </>
                    )}
                </>
            }>
            <div className="grid grid-2">
                <div className="card card-pad" style={{ boxShadow: "none" }}>
                    <div className="row" style={{ marginBottom: 12 }}>
                        <Avatar name={a.fullName} />
                        <div>
                            <div className="cell-title">{a.fullName}</div>
                            <AdmissionStatusBadge status={a.status} />
                        </div>
                    </div>
                    <dl className="kv">
                        <dt>Email</dt><dd>{a.email}</dd>
                        <dt>Mobile</dt><dd>{a.mobile}</dd>
                        <dt>Date of birth</dt><dd>{formatDate(a.dateOfBirth)}</dd>
                        <dt>Qualification</dt><dd>{a.qualification}</dd>
                        <dt>Address</dt><dd>{a.address}</dd>
                    </dl>
                </div>

                <div className="card card-pad" style={{ boxShadow: "none" }}>
                    <div className="stat-label">Selected batch</div>
                    <h3 style={{ margin: "4px 0 12px" }}>{a.batchName || "Batch no longer available"}</h3>
                    <dl className="kv">
                        <dt>Fees</dt><dd>{formatCurrency(a.batchFees)}</dd>
                        <dt>Faculty</dt><dd>{a.facultyName || "Unassigned"}</dd>
                        <dt>Submitted</dt><dd>{a.submittedAt ? formatDate(a.submittedAt) : "—"}</dd>
                        {a.reviewedAt && (<><dt>Reviewed</dt><dd>{formatDate(a.reviewedAt)}</dd></>)}
                        {a.remarks && (<><dt>Remarks</dt><dd>{a.remarks}</dd></>)}
                        {a.studentId && (<><dt>Student record</dt><dd>Created</dd></>)}
                    </dl>
                </div>
            </div>
        </Modal>
    );
}

/* ---------- Page ---------- */
function AdmissionsPage() {
    const toast = useToast();
    const { data, loading, error, reload } = useAsync(() => admissionApi.list(), []);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [batchFilter, setBatchFilter] = useState("");
    const [details, setDetails] = useState(null);
    const [toApprove, setToApprove] = useState(null);
    const [toReject, setToReject] = useState(null);
    const [approving, setApproving] = useState(false);

    const applications = useMemo(() => data || [], [data]);

    const batchOptions = useMemo(() => {
        const map = new Map();
        applications.forEach((a) => a.batchId && map.set(a.batchId, a.batchName || "Unknown batch"));
        return [...map.entries()];
    }, [applications]);

    const counts = useMemo(() => ({
        total: applications.length,
        pending: applications.filter((a) => a.status === "PENDING").length,
        approved: applications.filter((a) => a.status === "APPROVED").length,
        rejected: applications.filter((a) => a.status === "REJECTED").length
    }), [applications]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();

        return applications.filter((a) => {
            if (statusFilter && a.status !== statusFilter) return false;
            if (batchFilter && a.batchId !== batchFilter) return false;
            return !q || [a.fullName, a.email, a.mobile, a.batchName].some((v) => v.toLowerCase().includes(q));
        });
    }, [applications, search, statusFilter, batchFilter]);

    const confirmApprove = async () => {
        setApproving(true);

        try {
            await admissionApi.approve(toApprove.id);
            toast.success(`${toApprove.fullName} is now a registered student`);
            setToApprove(null);
            setDetails(null);
            reload();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not approve the application."));
        } finally {
            setApproving(false);
        }
    };

    const columns = [
        {
            header: "Applicant",
            render: (a) => (
                <div className="cell-main">
                    <Avatar name={a.fullName} />
                    <div style={{ minWidth: 0 }}>
                        <div className="cell-title">{a.fullName}</div>
                        <div className="cell-sub">{a.email}</div>
                    </div>
                </div>
            )
        },
        { header: "Batch", render: (a) => a.batchName || <span className="muted">Unavailable</span> },
        { header: "Mobile", render: (a) => a.mobile },
        { header: "Submitted", render: (a) => (a.submittedAt ? formatDate(a.submittedAt) : "—") },
        { header: "Status", render: (a) => <AdmissionStatusBadge status={a.status} /> },
        {
            header: "",
            className: "actions",
            render: (a) => (
                <>
                    <button type="button" className="icon-btn" title="View details" aria-label={`View ${a.fullName}`}
                        onClick={() => setDetails(a)}>
                        <Icon name="eye" size={18} />
                    </button>
                    {a.status === "PENDING" && (
                        <>
                            <button type="button" className="icon-btn" title="Approve" aria-label={`Approve ${a.fullName}`}
                                onClick={() => setToApprove(a)}>
                                <Icon name="check-circle" size={18} />
                            </button>
                            <button type="button" className="icon-btn danger" title="Reject" aria-label={`Reject ${a.fullName}`}
                                onClick={() => setToReject(a)}>
                                <Icon name="x-circle" size={18} />
                            </button>
                        </>
                    )}
                </>
            )
        }
    ];

    return (
        <div className="page">
            <PageHeader title="Admission Management" subtitle="Review online admission applications" />

            {loading && !data ? (
                <div className="card"><PageLoader label="Loading applications..." /></div>
            ) : error && !data ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    <div className="grid grid-4">
                        <StatCard icon="clipboard" tone="primary" label="Total applications" value={counts.total} />
                        <StatCard icon="clock" tone="warning" label="Pending" value={counts.pending} />
                        <StatCard icon="check-circle" tone="success" label="Approved" value={counts.approved} />
                        <StatCard icon="x-circle" tone="danger" label="Rejected" value={counts.rejected} />
                    </div>

                    <div className="card">
                        <div className="toolbar">
                            <SearchBox value={search} onChange={setSearch} placeholder="Search name, email, mobile or batch" />

                            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                                <option value="">All statuses</option>
                                <option value="PENDING">Pending</option>
                                <option value="APPROVED">Approved</option>
                                <option value="REJECTED">Rejected</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>

                            <select className="select" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter by batch">
                                <option value="">All batches</option>
                                {batchOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                            </select>

                            <span className="toolbar-spacer" />
                            <span className="muted">{rows.length} application{rows.length === 1 ? "" : "s"}</span>
                        </div>

                        <DataTable
                            columns={columns}
                            rows={rows}
                            empty={
                                <EmptyState icon="clipboard"
                                    title={applications.length === 0 ? "No applications yet" : "No matching applications"}
                                    message={applications.length === 0
                                        ? "Applications appear here once students apply for open batches."
                                        : "Try a different search or filter."} />
                            }
                        />
                    </div>
                </>
            )}

            {details && (
                <DetailsModal
                    application={details}
                    onClose={() => setDetails(null)}
                    onApprove={(a) => setToApprove(a)}
                    onReject={(a) => setToReject(a)}
                />
            )}

            {toApprove && (
                <ConfirmDialog
                    title="Approve application?"
                    message={`${toApprove.fullName} will become a registered student of "${toApprove.batchName}". A student record is created and linked to their account.`}
                    confirmLabel="Approve"
                    busy={approving}
                    onConfirm={confirmApprove}
                    onCancel={() => setToApprove(null)}
                />
            )}

            {toReject && (
                <RejectModal
                    application={toReject}
                    onClose={() => setToReject(null)}
                    onDone={() => { setToReject(null); setDetails(null); reload(); }}
                />
            )}
        </div>
    );
}

export default AdmissionsPage;
