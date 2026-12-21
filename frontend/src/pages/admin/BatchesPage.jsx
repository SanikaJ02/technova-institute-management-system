import { useMemo, useState } from "react";
import useAsync from "../../hooks/useAsync";
import { batchApi, facultyApi, paymentApi, studentApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { validateBatch } from "../../utils/validators";
import { indexById } from "../../utils/ids";
import { formatCurrency } from "../../utils/format";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Field, TextField, SelectField } from "../../components/ui/Field";
import { Avatar, Badge, FeeStatusBadge, LoadingButton, PageHeader, SearchBox } from "../../components/ui/Misc";

/* ---------- Add / edit batch ---------- */
function BatchFormModal({ batch, faculty, onClose, onSaved }) {
    const toast = useToast();
    const editing = Boolean(batch);

    const [form, setForm] = useState({
        name: batch?.name || "",
        fees: batch ? String(batch.fees) : "",
        facultyId: batch?.facultyId || "",
        admissionOpen: false,
        schedule: batch?.schedule || "",
        startDate: batch?.startDate || "",
        duration: batch?.duration || "",
        syllabus: batch?.syllabus || ""
    });
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const update = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setErrors((er) => ({ ...er, [field]: undefined }));
    };

    const submit = async (e) => {
        e.preventDefault();

        const found = validateBatch(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        setBusy(true);

        try {
            // Optional details students see on the batch card (blank = not set)
            const details = {
                schedule: form.schedule.trim(),
                startDate: form.startDate || null,
                duration: form.duration.trim(),
                syllabus: form.syllabus.trim()
            };

            if (editing) {
                // PUT /batches/id/{id} updates name, fees and the batch details
                await batchApi.update(batch.id, { name: form.name.trim(), fees: Number(form.fees), ...details });
                toast.success("Batch updated");
            } else {
                const payload = { name: form.name.trim(), fees: Number(form.fees), ...details };
                if (form.facultyId) payload.facultyId = form.facultyId;
                if (form.admissionOpen) payload.admissionOpen = true;

                await batchApi.create(payload);
                toast.success(`Batch "${payload.name}" was created`);
            }

            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not save the batch."));
            setBusy(false);
        }
    };

    return (
        <Modal
            title={editing ? "Edit Batch" : "Add Batch"}
            subtitle={editing ? "Update batch name, fees and details" : "Create a new training batch"}
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <LoadingButton type="submit" form="batch-form" loading={busy}>
                        {editing ? "Save Changes" : "Create Batch"}
                    </LoadingButton>
                </>
            }
        >
            <form id="batch-form" className="form-grid" onSubmit={submit} noValidate>
                <TextField className="full" label="Batch Name" required value={form.name}
                    onChange={update("name")} error={errors.name} placeholder="e.g. Java Full Stack - Jan 2026" />
                <TextField className="full" label="Fees" required type="number" min="1" step="1" value={form.fees}
                    onChange={update("fees")} error={errors.fees} placeholder="e.g. 45000" />

                <TextField label="Schedule" value={form.schedule} onChange={update("schedule")}
                    error={errors.schedule} placeholder="e.g. Mon-Fri, 10:00-12:00" />
                <TextField label="Duration" value={form.duration} onChange={update("duration")}
                    error={errors.duration} placeholder="e.g. 3 months" />
                <TextField className="full" label="Start Date" type="date" value={form.startDate}
                    onChange={update("startDate")} error={errors.startDate} />

                <Field className="full" label="Syllabus" error={errors.syllabus}
                    hint="Optional. One topic per line - students see it as a list.">
                    {(aria) => (
                        <textarea className="textarea input" rows={6} value={form.syllabus}
                            onChange={update("syllabus")} placeholder={"Python basics\nFunctions and modules\nOOP"} {...aria} />
                    )}
                </Field>

                {!editing && (
                    <SelectField className="full" label="Faculty" value={form.facultyId} onChange={update("facultyId")}
                        hint="Optional - you can assign or change faculty later.">
                        <option value="">No faculty yet</option>
                        {faculty.map((f) => (
                            <option key={f.id} value={f.id}>{f.name} - {f.specialization}</option>
                        ))}
                    </SelectField>
                )}

                {!editing && (
                    <label className="full row" style={{ flexWrap: "nowrap", cursor: "pointer" }}>
                        <input
                            type="checkbox"
                            checked={form.admissionOpen}
                            onChange={(e) => setForm((f) => ({ ...f, admissionOpen: e.target.checked }))}
                        />
                        <span>Open admissions for students right away</span>
                    </label>
                )}
            </form>
        </Modal>
    );
}

/* ---------- Assign faculty ---------- */
function AssignFacultyModal({ batch, faculty, onClose, onSaved }) {
    const toast = useToast();
    const [facultyId, setFacultyId] = useState(batch.facultyId || "");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();

        if (!facultyId) {
            setError("Select a faculty member");
            return;
        }

        setBusy(true);

        try {
            await batchApi.assignFaculty(batch.id, facultyId);
            toast.success("Faculty assigned successfully");
            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not assign the faculty member."));
            setBusy(false);
        }
    };

    return (
        <Modal
            title="Assign Faculty"
            subtitle={batch.name}
            size="narrow"
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <LoadingButton type="submit" form="assign-form" loading={busy}>
                        Assign
                    </LoadingButton>
                </>
            }
        >
            {faculty.length === 0 ? (
                <Alert type="warning">There are no faculty members yet. Add faculty first.</Alert>
            ) : (
                <form id="assign-form" onSubmit={submit} noValidate>
                    <SelectField label="Faculty" required value={facultyId} error={error}
                        onChange={(e) => { setFacultyId(e.target.value); setError(""); }}>
                        <option value="">Select faculty</option>
                        {faculty.map((f) => (
                            <option key={f.id} value={f.id}>{f.name} - {f.specialization}</option>
                        ))}
                    </SelectField>
                </form>
            )}
        </Modal>
    );
}

/* ---------- Batch details ---------- */
function BatchDetailsModal({ batch, teacher, onClose }) {
    // Real endpoints: students enrolled in this batch + payments for this batch
    const { data, loading, error } = useAsync(
        () => Promise.all([studentApi.byBatch(batch.id), paymentApi.byBatch(batch.id)]),
        [batch.id]
    );

    const [students, payments] = data || [[], []];

    const paidBy = useMemo(() => {
        const totals = {};
        payments.forEach((p) => {
            totals[p.studentId] = (totals[p.studentId] || 0) + p.amount;
        });
        return totals;
    }, [payments]);

    const collected = payments.reduce((sum, p) => sum + p.amount, 0);
    const expected = students.length * batch.fees;

    return (
        <Modal title={batch.name} subtitle="Batch details" size="wide" onClose={onClose}
            footer={<button type="button" className="btn btn-primary" onClick={onClose}>Close</button>}>

            <div className="grid grid-3" style={{ marginBottom: 18 }}>
                <div className="card card-pad">
                    <div className="stat-label">Fees per student</div>
                    <div className="stat-value">{formatCurrency(batch.fees)}</div>
                </div>
                <div className="card card-pad">
                    <div className="stat-label">Faculty</div>
                    <div className="cell-title" style={{ marginTop: 6 }}>
                        {teacher ? teacher.name : <Badge tone="warning">Unassigned</Badge>}
                    </div>
                    {teacher && <div className="cell-sub">{teacher.specialization}</div>}
                </div>
                <div className="card card-pad">
                    <div className="stat-label">Collected</div>
                    <div className="stat-value">{formatCurrency(collected)}</div>
                    <div className="stat-sub">of {formatCurrency(expected)} expected</div>
                </div>
            </div>

            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Enrolled students</h3>

            {loading ? (
                <PageLoader label="Loading students..." />
            ) : error ? (
                <Alert type="error">{error}</Alert>
            ) : (
                <div className="card" style={{ boxShadow: "none" }}>
                    <DataTable
                        pageSize={6}
                        rows={students}
                        empty={<EmptyState icon="users" title="No students enrolled" message="Students added to this batch will appear here." />}
                        columns={[
                            {
                                header: "Student",
                                render: (s) => (
                                    <div className="cell-main">
                                        <Avatar name={s.name} />
                                        <div style={{ minWidth: 0 }}>
                                            <div className="cell-title">{s.name}</div>
                                            <div className="cell-sub">{s.email}</div>
                                        </div>
                                    </div>
                                )
                            },
                            { header: "Paid", className: "num", render: (s) => formatCurrency(paidBy[s.id] || 0) },
                            { header: "Remaining", className: "num", render: (s) => formatCurrency(Math.max(batch.fees - (paidBy[s.id] || 0), 0)) },
                            { header: "Status", render: (s) => <FeeStatusBadge paid={paidBy[s.id] || 0} total={batch.fees} /> }
                        ]}
                    />
                </div>
            )}
        </Modal>
    );
}

/* ---------- Page ---------- */
function BatchesPage() {
    const toast = useToast();

    const { data, loading, error, reload } = useAsync(
        () => Promise.all([batchApi.list(), facultyApi.list(), studentApi.list()]),
        []
    );

    const [search, setSearch] = useState("");
    const [formFor, setFormFor] = useState(null);      // null | "new" | batch
    const [assignFor, setAssignFor] = useState(null);
    const [detailsFor, setDetailsFor] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    const [batches, faculty, students] = data || [[], [], []];
    const facultyMap = useMemo(() => indexById(faculty), [faculty]);

    const studentCount = useMemo(() => {
        const counts = {};
        students.forEach((s) => {
            counts[s.batchId] = (counts[s.batchId] || 0) + 1;
        });
        return counts;
    }, [students]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return batches;

        return batches.filter(
            (b) =>
                b.name.toLowerCase().includes(q) ||
                (facultyMap[b.facultyId]?.name || "").toLowerCase().includes(q)
        );
    }, [batches, search, facultyMap]);

    const confirmDelete = async () => {
        setDeleting(true);

        try {
            await batchApi.remove(toDelete.id);
            toast.success(`Batch "${toDelete.name}" was deleted`);
            setToDelete(null);
            reload();
        } catch (err) {
            // DELETE answers 400/404 without a body in some cases; the message
            // helper covers it. Otherwise: "Cannot delete batch because students are enrolled in it"
            toast.error(getErrorMessage(err, "Could not delete the batch."));
        } finally {
            setDeleting(false);
        }
    };

    // Open or close admissions for one batch
    const toggleAdmission = async (batch) => {
        setTogglingId(batch.id);

        try {
            await batchApi.setAdmission(batch.id, !batch.admissionOpen);
            toast.success(
                batch.admissionOpen
                    ? `Admissions closed for "${batch.name}"`
                    : `Admissions opened for "${batch.name}"`
            );
            reload();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not update admissions."));
        } finally {
            setTogglingId(null);
        }
    };

    const columns = [
        {
            header: "Batch",
            render: (b) => (
                <div className="cell-main">
                    <span className="avatar"><Icon name="layers" size={17} /></span>
                    <div className="cell-title">{b.name}</div>
                </div>
            )
        },
        { header: "Fees", className: "num", render: (b) => formatCurrency(b.fees) },
        {
            header: "Faculty",
            render: (b) => {
                const t = facultyMap[b.facultyId];
                return t ? t.name : <Badge tone="warning">Unassigned</Badge>;
            }
        },
        {
            header: "Students",
            className: "num",
            render: (b) => studentCount[b.id] || 0
        },
        {
            header: "Admissions",
            render: (b) => (
                <Badge tone={b.admissionOpen ? "success" : "neutral"}>
                    {b.admissionOpen ? "Open" : "Closed"}
                </Badge>
            )
        },
        {
            header: "",
            className: "actions",
            render: (b) => (
                <>
                    <button type="button" className="icon-btn" title="View details" aria-label={`View ${b.name}`}
                        disabled={!b.id} onClick={() => setDetailsFor(b)}>
                        <Icon name="eye" size={18} />
                    </button>
                    <button type="button" className="icon-btn"
                        title={b.admissionOpen ? "Close admissions" : "Open admissions"}
                        aria-label={`${b.admissionOpen ? "Close" : "Open"} admissions for ${b.name}`}
                        disabled={!b.id || togglingId === b.id} onClick={() => toggleAdmission(b)}>
                        <Icon name={b.admissionOpen ? "lock" : "unlock"} size={18} />
                    </button>
                    <button type="button" className="icon-btn" title="Assign faculty" aria-label={`Assign faculty to ${b.name}`}
                        disabled={!b.id} onClick={() => setAssignFor(b)}>
                        <Icon name="user-plus" size={18} />
                    </button>
                    <button type="button" className="icon-btn" title="Edit batch" aria-label={`Edit ${b.name}`}
                        disabled={!b.id} onClick={() => setFormFor(b)}>
                        <Icon name="edit" size={18} />
                    </button>
                    <button type="button" className="icon-btn danger" title="Delete batch" aria-label={`Delete ${b.name}`}
                        disabled={!b.id} onClick={() => setToDelete(b)}>
                        <Icon name="trash" size={18} />
                    </button>
                </>
            )
        }
    ];

    return (
        <div className="page">
            <PageHeader
                title="Batches"
                subtitle="Create batches, assign faculty and manage fees"
                actions={
                    <button type="button" className="btn btn-primary" onClick={() => setFormFor("new")}>
                        <Icon name="plus" size={18} /> Add Batch
                    </button>
                }
            />

            <div className="card">
                <div className="toolbar">
                    <SearchBox value={search} onChange={setSearch} placeholder="Search batches or faculty" />
                    <span className="toolbar-spacer" />
                    <span className="muted">{rows.length} batch{rows.length === 1 ? "" : "es"}</span>
                </div>

                {loading && !data ? (
                    <PageLoader label="Loading batches..." />
                ) : error && !data ? (
                    <ErrorState message={error} onRetry={reload} />
                ) : (
                    <DataTable
                        columns={columns}
                        rows={rows}
                        empty={
                            <EmptyState
                                icon="layers"
                                title={batches.length === 0 ? "No batches yet" : "No matching batches"}
                                message={batches.length === 0 ? "Create your first batch to start enrolling students." : "Try a different search."}
                            />
                        }
                    />
                )}
            </div>

            {formFor && (
                <BatchFormModal
                    batch={formFor === "new" ? null : formFor}
                    faculty={faculty}
                    onClose={() => setFormFor(null)}
                    onSaved={() => {
                        setFormFor(null);
                        reload();
                    }}
                />
            )}

            {assignFor && (
                <AssignFacultyModal
                    batch={assignFor}
                    faculty={faculty}
                    onClose={() => setAssignFor(null)}
                    onSaved={() => {
                        setAssignFor(null);
                        reload();
                    }}
                />
            )}

            {detailsFor && (
                <BatchDetailsModal
                    batch={detailsFor}
                    teacher={facultyMap[detailsFor.facultyId]}
                    onClose={() => setDetailsFor(null)}
                />
            )}

            {toDelete && (
                <ConfirmDialog
                    title="Delete batch?"
                    message={`This permanently deletes "${toDelete.name}". Batches that have students, attendance or payment records cannot be deleted.`}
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

export default BatchesPage;
