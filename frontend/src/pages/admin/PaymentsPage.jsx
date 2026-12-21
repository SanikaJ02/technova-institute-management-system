import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import { batchApi, paymentApi, studentApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { validatePayment } from "../../utils/validators";
import { indexById } from "../../utils/ids";
import { PAYMENT_MODES, formatCurrency, formatDate, paymentModeLabel, todayISO } from "../../utils/format";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Field, SelectField, TextField } from "../../components/ui/Field";
import { Avatar, Badge, FeeStatusBadge, LoadingButton, PageHeader, SearchBox, StatCard } from "../../components/ui/Misc";

/* ---------- Record payment ---------- */
function RecordPaymentModal({ students, batches, presetStudentId, onClose, onSaved }) {
    const toast = useToast();

    const preset = students.find((s) => s.id === presetStudentId);

    const [batchId, setBatchId] = useState(preset?.batchId || "");
    const [form, setForm] = useState({
        studentId: preset?.id || "",
        amount: "",
        paymentDate: todayISO(),
        paymentMode: "CASH",
        transactionId: ""
    });
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const student = students.find((s) => s.id === form.studentId) || null;
    const batch = batches.find((b) => b.id === (student?.batchId || batchId)) || null;
    const batchStudents = students.filter((s) => s.batchId === batchId);

    // Live figures straight from the backend for the selected student
    const fees = useAsync(
        () =>
            student
                ? Promise.all([
                    paymentApi.totalPaid(student.id, student.batchId),
                    paymentApi.remaining(student.id, student.batchId)
                ])
                : Promise.resolve(null),
        [student?.id, student?.batchId]
    );

    const [paid, remaining] = fees.data && !fees.loading ? fees.data : [null, null];

    const update = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setErrors((er) => ({ ...er, [field]: undefined }));
    };

    const submit = async (e) => {
        e.preventDefault();

        const found = validatePayment(form, remaining);
        setErrors(found);
        if (Object.keys(found).length) return;

        setBusy(true);

        try {
            const payload = {
                studentId: student.id,
                // The backend requires the batch to match the student's batch
                batchId: student.batchId,
                amount: Number(form.amount),
                paymentDate: form.paymentDate,
                paymentMode: form.paymentMode
            };

            if (form.paymentMode !== "CASH") payload.transactionId = form.transactionId.trim();

            await paymentApi.create(payload);

            toast.success(`Payment of ${formatCurrency(payload.amount)} recorded for ${student.name}`);
            onSaved();
        } catch (err) {
            // e.g. "Payment exceeds remaining fees"
            toast.error(getErrorMessage(err, "Could not record the payment."));
            setBusy(false);
        }
    };

    const fullyPaid = remaining !== null && remaining <= 0;

    return (
        <Modal
            title="Record Payment"
            subtitle="Add a fee payment for a student"
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <LoadingButton type="submit" form="payment-form" loading={busy} disabled={fullyPaid || !student}>
                        Record Payment
                    </LoadingButton>
                </>
            }
        >
            {students.length === 0 ? (
                <Alert type="warning">
                    There are no students yet. <Link to="/admin/students">Add a student</Link> first.
                </Alert>
            ) : (
                <form id="payment-form" className="form-grid" onSubmit={submit} noValidate>
                    <SelectField label="Batch" value={batchId}
                        onChange={(e) => {
                            setBatchId(e.target.value);
                            setForm((f) => ({ ...f, studentId: "" }));
                            setErrors((er) => ({ ...er, studentId: undefined }));
                        }}>
                        <option value="">Select a batch</option>
                        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </SelectField>

                    <SelectField label="Student" required value={form.studentId} error={errors.studentId}
                        onChange={update("studentId")} disabled={!batchId}>
                        <option value="">{batchId ? "Select a student" : "Select a batch first"}</option>
                        {batchStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </SelectField>

                    {student && (
                        <div className="full">
                            {fees.error ? (
                                <Alert type="error">{fees.error}</Alert>
                            ) : fees.loading ? (
                                <div className="muted row"><span className="spinner" /> Loading fee details...</div>
                            ) : (
                                <div className="grid grid-3" style={{ gap: 10 }}>
                                    <div className="card card-pad" style={{ boxShadow: "none" }}>
                                        <div className="stat-label">Total fees</div>
                                        <div className="cell-title">{formatCurrency(batch?.fees)}</div>
                                    </div>
                                    <div className="card card-pad" style={{ boxShadow: "none" }}>
                                        <div className="stat-label">Paid</div>
                                        <div className="cell-title" style={{ color: "var(--success)" }}>{formatCurrency(paid)}</div>
                                    </div>
                                    <div className="card card-pad" style={{ boxShadow: "none" }}>
                                        <div className="stat-label">Remaining</div>
                                        <div className="cell-title" style={{ color: remaining > 0 ? "var(--warning)" : "var(--success)" }}>
                                            {formatCurrency(remaining)}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {fullyPaid && (
                                <div style={{ marginTop: 10 }}>
                                    <Alert type="success">This student has paid the full fees. No further payment can be recorded.</Alert>
                                </div>
                            )}
                        </div>
                    )}

                    <Field label="Amount" required error={errors.amount}
                        hint={remaining > 0 ? `Up to ${formatCurrency(remaining)}` : undefined}>
                        {(aria) => (
                            <div className="row" style={{ flexWrap: "nowrap" }}>
                                <input className="input" type="number" min="1" step="1" value={form.amount}
                                    onChange={update("amount")} placeholder="e.g. 5000" disabled={fullyPaid} {...aria} />
                                {remaining > 0 && (
                                    <button type="button" className="btn btn-secondary btn-sm"
                                        onClick={() => { setForm((f) => ({ ...f, amount: String(remaining) })); setErrors((er) => ({ ...er, amount: undefined })); }}>
                                        Full
                                    </button>
                                )}
                            </div>
                        )}
                    </Field>

                    <TextField label="Payment Date" required type="date" value={form.paymentDate}
                        max={todayISO()} onChange={update("paymentDate")} error={errors.paymentDate} />

                    <SelectField label="Payment Mode" required value={form.paymentMode}
                        onChange={update("paymentMode")} error={errors.paymentMode}>
                        {PAYMENT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </SelectField>

                    {form.paymentMode !== "CASH" && (
                        <TextField label="Transaction ID" required value={form.transactionId}
                            onChange={update("transactionId")} error={errors.transactionId} placeholder="Reference / UTR number" />
                    )}
                </form>
            )}
        </Modal>
    );
}

/* ---------- Page ---------- */
function PaymentsPage() {
    const { data, loading, error, reload } = useAsync(
        () => Promise.all([paymentApi.list(), studentApi.list(), batchApi.list()]),
        []
    );

    const [tab, setTab] = useState("fees");
    const [search, setSearch] = useState("");
    const [batchFilter, setBatchFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [modeFilter, setModeFilter] = useState("");
    const [recordFor, setRecordFor] = useState(null); // null | "" (blank form) | studentId
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const toast = useToast();

    const confirmDelete = async () => {
        setDeleting(true);

        try {
            await paymentApi.remove(toDelete.id);
            toast.success("Payment deleted. The student's fee summary was updated.");
            setToDelete(null);
            reload();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not delete the payment."));
        } finally {
            setDeleting(false);
        }
    };

    const [payments, students, batches] = data || [[], [], []];
    const studentMap = useMemo(() => indexById(students), [students]);
    const batchMap = useMemo(() => indexById(batches), [batches]);

    // Total paid per student (a student belongs to exactly one batch)
    const paidByStudent = useMemo(() => {
        const totals = {};
        payments.forEach((p) => {
            totals[p.studentId] = (totals[p.studentId] || 0) + p.amount;
        });
        return totals;
    }, [payments]);

    const feeRows = useMemo(() => {
        const q = search.trim().toLowerCase();

        return students
            .map((s) => {
                const total = batchMap[s.batchId]?.fees || 0;
                const paid = paidByStudent[s.id] || 0;
                return { student: s, batch: batchMap[s.batchId], total, paid, remaining: Math.max(total - paid, 0) };
            })
            .filter((r) => {
                if (batchFilter && r.student.batchId !== batchFilter) return false;

                const status = r.total > 0 && r.paid >= r.total ? "PAID" : r.paid > 0 ? "PARTIAL" : "UNPAID";
                if (statusFilter && status !== statusFilter) return false;

                return !q || r.student.name.toLowerCase().includes(q);
            });
    }, [students, batchMap, paidByStudent, search, batchFilter, statusFilter]);

    const paymentRows = useMemo(() => {
        const q = search.trim().toLowerCase();

        return [...payments]
            .filter((p) => {
                if (batchFilter && p.batchId !== batchFilter) return false;
                if (modeFilter && p.paymentMode !== modeFilter) return false;

                return (
                    !q ||
                    (studentMap[p.studentId]?.name || "").toLowerCase().includes(q) ||
                    p.transactionId.toLowerCase().includes(q)
                );
            })
            .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
    }, [payments, studentMap, search, batchFilter, modeFilter]);

    // Overall figures
    const collected = payments.reduce((sum, p) => sum + p.amount, 0);
    const expected = students.reduce((sum, s) => sum + (batchMap[s.batchId]?.fees || 0), 0);
    const pending = Math.max(expected - collected, 0);

    const feeColumns = [
        {
            header: "Student",
            render: (r) => (
                <div className="cell-main">
                    <Avatar name={r.student.name} />
                    <div style={{ minWidth: 0 }}>
                        <div className="cell-title">{r.student.name}</div>
                        <div className="cell-sub">{r.batch?.name || "Unknown batch"}</div>
                    </div>
                </div>
            )
        },
        { header: "Total fees", className: "num", render: (r) => formatCurrency(r.total) },
        { header: "Paid", className: "num", render: (r) => <span style={{ color: "var(--success)", fontWeight: 600 }}>{formatCurrency(r.paid)}</span> },
        { header: "Remaining", className: "num", render: (r) => <span style={{ color: r.remaining > 0 ? "var(--warning)" : "var(--text-muted)", fontWeight: 600 }}>{formatCurrency(r.remaining)}</span> },
        { header: "Status", render: (r) => <FeeStatusBadge paid={r.paid} total={r.total} /> },
        {
            header: "",
            className: "actions",
            render: (r) => (
                <button type="button" className="btn btn-secondary btn-sm" disabled={r.remaining <= 0 || !r.student.id}
                    onClick={() => setRecordFor(r.student.id)}>
                    <Icon name="plus" size={15} /> Pay
                </button>
            )
        }
    ];

    const paymentColumns = [
        { header: "Date", render: (p) => formatDate(p.paymentDate) },
        {
            header: "Student",
            render: (p) => (
                <div>
                    <div className="cell-title">{studentMap[p.studentId]?.name || "Unknown student"}</div>
                    <div className="cell-sub">{batchMap[p.batchId]?.name || "Unknown batch"}</div>
                </div>
            )
        },
        { header: "Mode", render: (p) => <Badge tone="primary">{paymentModeLabel(p.paymentMode)}</Badge> },
        { header: "Transaction ID", render: (p) => p.transactionId ? <span className="mono">{p.transactionId}</span> : <span className="muted">—</span> },
        { header: "Amount", className: "num", render: (p) => <strong>{formatCurrency(p.amount)}</strong> },
        {
            header: "",
            className: "actions",
            render: (p) => (
                <button type="button" className="icon-btn danger" title="Delete payment"
                    aria-label="Delete this payment" disabled={!p.id} onClick={() => setToDelete(p)}>
                    <Icon name="trash" size={18} />
                </button>
            )
        }
    ];

    return (
        <div className="page">
            <PageHeader
                title="Payments"
                subtitle="Record fee payments and track paid and remaining fees"
                actions={
                    <button type="button" className="btn btn-primary" onClick={() => setRecordFor("")}>
                        <Icon name="plus" size={18} /> Record Payment
                    </button>
                }
            />

            {loading && !data ? (
                <div className="card"><PageLoader label="Loading payments..." /></div>
            ) : error && !data ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    <div className="grid grid-4">
                        <StatCard icon="check-circle" tone="success" label="Collected" value={formatCurrency(collected)} sub={`${payments.length} payment${payments.length === 1 ? "" : "s"}`} />
                        <StatCard icon="clock" tone="warning" label="Remaining" value={formatCurrency(pending)} sub="Across all students" />
                        <StatCard icon="credit-card" tone="info" label="Total fees" value={formatCurrency(expected)} sub={`${students.length} student${students.length === 1 ? "" : "s"}`} />
                        <StatCard icon="trending-up" tone="primary" label="Collection rate" value={expected ? `${Math.min(100, Math.round((collected / expected) * 100))}%` : "—"} />
                    </div>

                    <div className="card">
                        <div className="tabs" style={{ padding: "0 12px" }} role="tablist">
                            <button type="button" role="tab" aria-selected={tab === "fees"} className={`tab ${tab === "fees" ? "active" : ""}`} onClick={() => setTab("fees")}>
                                Fee Status
                            </button>
                            <button type="button" role="tab" aria-selected={tab === "records"} className={`tab ${tab === "records" ? "active" : ""}`} onClick={() => setTab("records")}>
                                Payment Records
                            </button>
                        </div>

                        <div className="toolbar">
                            <SearchBox value={search} onChange={setSearch}
                                placeholder={tab === "fees" ? "Search students" : "Search student or transaction ID"} />

                            <select className="select" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter by batch">
                                <option value="">All batches</option>
                                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                            </select>

                            {tab === "fees" ? (
                                <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                                    <option value="">All statuses</option>
                                    <option value="PAID">Paid</option>
                                    <option value="PARTIAL">Partial</option>
                                    <option value="UNPAID">Unpaid</option>
                                </select>
                            ) : (
                                <select className="select" value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} aria-label="Filter by payment mode">
                                    <option value="">All modes</option>
                                    {PAYMENT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                                </select>
                            )}
                        </div>

                        {tab === "fees" ? (
                            <DataTable
                                columns={feeColumns}
                                rows={feeRows}
                                rowKey={(r) => r.student.id}
                                empty={<EmptyState icon="users" title="No students found" message="Add students to a batch to track their fees." />}
                            />
                        ) : (
                            <DataTable
                                columns={paymentColumns}
                                rows={paymentRows}
                                empty={<EmptyState icon="credit-card" title="No payments found" message="Recorded payments will appear here." />}
                            />
                        )}
                    </div>
                </>
            )}

            {toDelete && (
                <ConfirmDialog
                    title="Delete this payment?"
                    message={`This removes the ${formatCurrency(toDelete.amount)} payment of ${formatDate(toDelete.paymentDate)} (${studentMap[toDelete.studentId]?.name || "unknown student"}). Use it to fix a wrongly recorded payment; the student's paid and remaining fees are recalculated.`}
                    confirmLabel="Delete"
                    danger
                    busy={deleting}
                    onConfirm={confirmDelete}
                    onCancel={() => setToDelete(null)}
                />
            )}

            {recordFor !== null && (
                <RecordPaymentModal
                    students={students}
                    batches={batches}
                    presetStudentId={recordFor}
                    onClose={() => setRecordFor(null)}
                    onSaved={() => {
                        setRecordFor(null);
                        reload();
                    }}
                />
            )}
        </div>
    );
}

export default PaymentsPage;
