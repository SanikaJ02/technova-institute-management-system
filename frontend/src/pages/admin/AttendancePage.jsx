import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import useLookups from "../../hooks/useLookups";
import { attendanceApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { formatDate, todayISO } from "../../utils/format";
import DataTable from "../../components/ui/DataTable";
import { Modal } from "../../components/ui/Modal";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Avatar, Badge, LoadingButton, PageHeader, StatCard } from "../../components/ui/Misc";

/* ---------- Present / Absent toggle ---------- */
function StatusToggle({ value, onChange, disabled }) {
    return (
        <div className="seg" role="group" aria-label="Attendance status">
            <button type="button" className={value === "PRESENT" ? "on-present" : ""}
                disabled={disabled} aria-pressed={value === "PRESENT"} onClick={() => onChange("PRESENT")}>
                Present
            </button>
            <button type="button" className={value === "ABSENT" ? "on-absent" : ""}
                disabled={disabled} aria-pressed={value === "ABSENT"} onClick={() => onChange("ABSENT")}>
                Absent
            </button>
        </div>
    );
}

/* ---------- Mark attendance ---------- */
function MarkAttendance({ lookups }) {
    const toast = useToast();
    const { batches, students, facultyMap } = lookups;

    const [batchId, setBatchId] = useState("");
    const [date, setDate] = useState(todayISO());
    const [marks, setMarks] = useState({ batchId: "", map: {} });
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(null); // null | { sessionId, map }

    const batch = batches.find((b) => b.id === batchId) || null;
    const teacher = batch ? facultyMap[batch.facultyId] : null;

    const batchStudents = useMemo(
        () => students.filter((s) => s.batchId === batchId),
        [students, batchId]
    );

    // Has attendance already been marked for this batch and date?
    const existing = useAsync(
        () => (batchId && date ? attendanceApi.byBatchAndDate(batchId, date) : Promise.resolve(null)),
        [batchId, date]
    );

    const alreadyMarked = existing.data || null;

    // Everyone is PRESENT by default; the teacher only flips the absentees
    const statusOf = (studentId) => (marks.batchId === batchId && marks.map[studentId]) || "PRESENT";

    const setStatus = (studentId, status) =>
        setMarks((m) => ({
            batchId,
            map: { ...(m.batchId === batchId ? m.map : {}), [studentId]: status }
        }));

    const setAll = (status) =>
        setMarks({ batchId, map: Object.fromEntries(batchStudents.map((s) => [s.id, status])) });

    const absentCount = batchStudents.filter((s) => statusOf(s.id) === "ABSENT").length;

    const blocker = !batch
        ? ""
        : !batch.facultyId
            ? "no-faculty"
            : batchStudents.length === 0
                ? "no-students"
                : "";

    const submit = async () => {
        setSaving(true);

        try {
            await attendanceApi.mark({
                batchId: batch.id,
                // The backend requires the faculty assigned to the batch
                facultyId: batch.facultyId,
                date,
                records: batchStudents.map((s) => ({ studentId: s.id, status: statusOf(s.id) }))
            });

            toast.success(`Attendance saved for ${formatDate(date)}`);
            existing.reload();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not save attendance."));
        } finally {
            setSaving(false);
        }
    };

    const studentName = (id) => lookups.studentMap[id]?.name || "Unknown student";

    // Correct a saved session (ADMIN only): start from the saved marks
    const startEdit = () =>
        setEditing({
            sessionId: alreadyMarked.id,
            map: Object.fromEntries(alreadyMarked.records.map((r) => [r.studentId, r.status]))
        });

    const editStatus = (studentId) => editing?.map[studentId] || "PRESENT";

    const saveEdit = async () => {
        setSaving(true);

        try {
            await attendanceApi.update(
                editing.sessionId,
                alreadyMarked.records.map((r) => ({ studentId: r.studentId, status: editStatus(r.studentId) }))
            );

            toast.success(`Attendance for ${formatDate(date)} was corrected`);
            setEditing(null);
            existing.reload();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not update attendance."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="card">
            <div className="toolbar">
                <select className="select" value={batchId} onChange={(e) => { setBatchId(e.target.value); setEditing(null); }} aria-label="Batch">
                    <option value="">Select a batch</option>
                    {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>

                <input className="input" type="date" value={date} style={{ width: "auto" }}
                    max={todayISO()} onChange={(e) => { setDate(e.target.value); setEditing(null); }} aria-label="Attendance date" />

                <span className="toolbar-spacer" />
                {teacher && <span className="muted">Faculty: <strong>{teacher.name}</strong></span>}
            </div>

            {!batch ? (
                <EmptyState icon="calendar" title="Select a batch"
                    message="Choose a batch and a date to mark attendance for its students." />
            ) : blocker === "no-faculty" ? (
                <div className="card-body">
                    <Alert type="warning">
                        This batch has no faculty assigned. The backend only accepts attendance for the
                        faculty assigned to the batch, so <Link to="/admin/batches">assign a faculty member</Link> first.
                    </Alert>
                </div>
            ) : blocker === "no-students" ? (
                <EmptyState icon="users" title="No students in this batch" message="Add students to this batch before marking attendance." />
            ) : !date ? (
                <EmptyState icon="calendar" title="Pick a date" />
            ) : existing.loading ? (
                <PageLoader label="Checking existing attendance..." />
            ) : existing.error ? (
                <ErrorState message={existing.error} onRetry={existing.reload} />
            ) : alreadyMarked ? (
                <>
                    <div className="card-body">
                        <Alert
                            type="info"
                            action={!editing && (
                                <button type="button" className="btn btn-secondary btn-sm" onClick={startEdit}>
                                    Edit attendance
                                </button>
                            )}
                        >
                            Attendance for <strong>{batch.name}</strong> on <strong>{formatDate(date)}</strong> has
                            already been recorded.{" "}
                            {editing ? "Change the marks below and save." : "You can correct the marks if there was a mistake."}
                        </Alert>
                    </div>
                    <DataTable
                        pageSize={50}
                        rows={alreadyMarked.records}
                        rowKey={(r) => r.studentId}
                        columns={[
                            { header: "Student", render: (r) => <span className="cell-title">{studentName(r.studentId)}</span> },
                            {
                                header: "Status",
                                className: "actions",
                                render: (r) => editing ? (
                                    <StatusToggle value={editStatus(r.studentId)} disabled={saving}
                                        onChange={(v) => setEditing((ed) => ({ ...ed, map: { ...ed.map, [r.studentId]: v } }))} />
                                ) : (
                                    <Badge tone={r.status === "PRESENT" ? "success" : "danger"}>{r.status === "PRESENT" ? "Present" : "Absent"}</Badge>
                                )
                            }
                        ]}
                    />
                    {editing && (
                        <div className="modal-foot" style={{ borderRadius: "0 0 12px 12px" }}>
                            <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => setEditing(null)}>Cancel</button>
                            <LoadingButton type="button" loading={saving} onClick={saveEdit}>Save Changes</LoadingButton>
                        </div>
                    )}
                </>
            ) : (
                <>
                    <div className="toolbar">
                        <span className="muted">
                            {batchStudents.length} students · <strong>{batchStudents.length - absentCount}</strong> present · <strong>{absentCount}</strong> absent
                        </span>
                        <span className="toolbar-spacer" />
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("PRESENT")}>All present</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("ABSENT")}>All absent</button>
                    </div>

                    <DataTable
                        pageSize={50}
                        rows={batchStudents}
                        columns={[
                            {
                                header: "Student",
                                render: (s) => (
                                    <div className="cell-main">
                                        <Avatar name={s.name} />
                                        <div className="cell-title">{s.name}</div>
                                    </div>
                                )
                            },
                            {
                                header: "Status",
                                className: "actions",
                                render: (s) => <StatusToggle value={statusOf(s.id)} onChange={(v) => setStatus(s.id, v)} disabled={saving} />
                            }
                        ]}
                    />

                    <div className="modal-foot" style={{ borderRadius: "0 0 12px 12px" }}>
                        <LoadingButton type="button" loading={saving} onClick={submit}>
                            Save Attendance
                        </LoadingButton>
                    </div>
                </>
            )}
        </div>
    );
}

/* ---------- View records ---------- */
function SessionModal({ session, studentMap, onClose }) {
    return (
        <Modal title={`Attendance – ${formatDate(session.date)}`} onClose={onClose}
            footer={<button type="button" className="btn btn-primary" onClick={onClose}>Close</button>}>
            <div className="card" style={{ boxShadow: "none" }}>
                <DataTable
                    pageSize={10}
                    rows={session.records}
                    rowKey={(r) => r.studentId}
                    columns={[
                        { header: "Student", render: (r) => <span className="cell-title">{studentMap[r.studentId]?.name || "Unknown student"}</span> },
                        { header: "Status", className: "actions", render: (r) => <Badge tone={r.status === "PRESENT" ? "success" : "danger"}>{r.status === "PRESENT" ? "Present" : "Absent"}</Badge> }
                    ]}
                />
            </div>
        </Modal>
    );
}

function AttendanceRecords({ lookups }) {
    const { batches, students, studentMap, facultyMap } = lookups;
    const [batchId, setBatchId] = useState("");
    const [openSession, setOpenSession] = useState(null);

    const records = useAsync(
        () => (batchId ? attendanceApi.byBatch(batchId) : Promise.resolve([])),
        [batchId]
    );

    const sessions = useMemo(
        () => [...(records.data || [])].sort((a, b) => b.date.localeCompare(a.date)),
        [records.data]
    );

    const batch = batches.find((b) => b.id === batchId);

    // Per-student totals across all sessions
    const perStudent = useMemo(() => {
        const totals = {};

        students.filter((s) => s.batchId === batchId).forEach((s) => {
            totals[s.id] = { student: s, present: 0, total: 0 };
        });

        sessions.forEach((session) =>
            session.records.forEach((r) => {
                if (!totals[r.studentId]) {
                    totals[r.studentId] = {
                        student: studentMap[r.studentId] || { id: r.studentId, name: "Unknown student" },
                        present: 0,
                        total: 0
                    };
                }
                totals[r.studentId].total += 1;
                if (r.status === "PRESENT") totals[r.studentId].present += 1;
            })
        );

        return Object.values(totals).sort((a, b) => a.student.name.localeCompare(b.student.name));
    }, [sessions, students, studentMap, batchId]);

    const totalMarks = sessions.reduce((n, s) => n + s.records.length, 0);
    const totalPresent = sessions.reduce((n, s) => n + s.records.filter((r) => r.status === "PRESENT").length, 0);
    const overall = totalMarks ? Math.round((totalPresent / totalMarks) * 100) : null;

    return (
        <div className="stack" style={{ gap: 18 }}>
            <div className="card">
                <div className="toolbar" style={{ borderBottom: 0 }}>
                    <select className="select" value={batchId} onChange={(e) => setBatchId(e.target.value)} aria-label="Batch">
                        <option value="">Select a batch</option>
                        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <span className="toolbar-spacer" />
                    {batch && <span className="muted">Faculty: <strong>{facultyMap[batch.facultyId]?.name || "Unassigned"}</strong></span>}
                </div>
            </div>

            {!batchId ? (
                <div className="card"><EmptyState icon="calendar" title="Select a batch" message="Choose a batch to view its attendance records." /></div>
            ) : records.loading && !records.data ? (
                <div className="card"><PageLoader label="Loading attendance..." /></div>
            ) : records.error && !records.data ? (
                <div className="card"><ErrorState message={records.error} onRetry={records.reload} /></div>
            ) : (
                <>
                    <div className="grid grid-3">
                        <StatCard icon="calendar" tone="primary" label="Sessions recorded" value={sessions.length} />
                        <StatCard icon="users" tone="info" label="Students" value={perStudent.length} />
                        <StatCard icon="trending-up" tone="success" label="Overall attendance" value={overall === null ? "—" : `${overall}%`} />
                    </div>

                    <div className="card">
                        <div className="card-head"><h3>Sessions</h3></div>
                        <DataTable
                            pageSize={8}
                            rows={sessions}
                            empty={<EmptyState icon="calendar" title="No attendance recorded" message="Mark attendance for this batch to see records here." />}
                            columns={[
                                { header: "Date", render: (s) => <span className="cell-title">{formatDate(s.date)}</span> },
                                { header: "Present", className: "num", render: (s) => s.records.filter((r) => r.status === "PRESENT").length },
                                { header: "Absent", className: "num", render: (s) => s.records.filter((r) => r.status === "ABSENT").length },
                                {
                                    header: "Attendance",
                                    className: "num",
                                    render: (s) => {
                                        const p = s.records.filter((r) => r.status === "PRESENT").length;
                                        return s.records.length ? `${Math.round((p / s.records.length) * 100)}%` : "—";
                                    }
                                },
                                {
                                    header: "",
                                    className: "actions",
                                    render: (s) => (
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpenSession(s)}>View</button>
                                    )
                                }
                            ]}
                        />
                    </div>

                    <div className="card">
                        <div className="card-head"><h3>Student-wise attendance</h3></div>
                        <DataTable
                            pageSize={10}
                            rows={perStudent}
                            rowKey={(r) => r.student.id}
                            empty={<EmptyState icon="users" title="No students" />}
                            columns={[
                                { header: "Student", render: (r) => <span className="cell-title">{r.student.name}</span> },
                                { header: "Present", className: "num", render: (r) => r.present },
                                { header: "Sessions", className: "num", render: (r) => r.total },
                                {
                                    header: "Attendance",
                                    render: (r) => {
                                        if (!r.total) return <span className="muted">—</span>;
                                        const pct = Math.round((r.present / r.total) * 100);
                                        return (
                                            <div className="row" style={{ flexWrap: "nowrap", minWidth: 150 }}>
                                                <div className="progress" style={{ flex: 1 }}><span style={{ width: `${pct}%` }} /></div>
                                                <span style={{ width: 40, textAlign: "right", fontWeight: 600 }}>{pct}%</span>
                                            </div>
                                        );
                                    }
                                }
                            ]}
                        />
                    </div>
                </>
            )}

            {openSession && <SessionModal session={openSession} studentMap={studentMap} onClose={() => setOpenSession(null)} />}
        </div>
    );
}

/* ---------- Page ---------- */
function AttendancePage() {
    const lookups = useLookups();
    const [tab, setTab] = useState("mark");

    return (
        <div className="page">
            <PageHeader title="Attendance" subtitle="Mark daily attendance and review attendance records" />

            <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === "mark"} className={`tab ${tab === "mark" ? "active" : ""}`} onClick={() => setTab("mark")}>
                    Mark Attendance
                </button>
                <button type="button" role="tab" aria-selected={tab === "records"} className={`tab ${tab === "records" ? "active" : ""}`} onClick={() => setTab("records")}>
                    Attendance Records
                </button>
            </div>

            {lookups.loading ? (
                <div className="card"><PageLoader label="Loading..." /></div>
            ) : lookups.error ? (
                <div className="card"><ErrorState message={lookups.error} onRetry={lookups.reload} /></div>
            ) : tab === "mark" ? (
                <MarkAttendance lookups={lookups} />
            ) : (
                <AttendanceRecords lookups={lookups} />
            )}
        </div>
    );
}

export default AttendancePage;
