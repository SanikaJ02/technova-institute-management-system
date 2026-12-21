import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import { facultyPortalApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { formatDate, todayISO } from "../../utils/format";
import { indexById } from "../../utils/ids";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { Modal } from "../../components/ui/Modal";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Avatar, Badge, LoadingButton, PageHeader, StatCard } from "../../components/ui/Misc";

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

/* ---------- Students of this batch ---------- */
function StudentsTab({ students }) {
    return (
        <div className="card">
            <DataTable
                rows={students}
                pageSize={10}
                empty={<EmptyState icon="users" title="No students yet" message="Students appear here once their admission is approved." />}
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
                    { header: "Email", render: (s) => s.email },
                    { header: "Phone", render: (s) => s.phone }
                ]}
            />
        </div>
    );
}

/* ---------- Mark attendance ---------- */
function MarkTab({ batch, students, sessions, studentMap, onSaved }) {
    const toast = useToast();

    const [date, setDate] = useState(todayISO());
    const [marks, setMarks] = useState({});
    const [saving, setSaving] = useState(false);

    const existing = sessions.find((s) => s.date === date) || null;

    // Everyone is PRESENT by default; only the absentees are flipped
    const statusOf = (id) => marks[id] || "PRESENT";
    const absent = students.filter((s) => statusOf(s.id) === "ABSENT").length;

    const setAll = (status) => setMarks(Object.fromEntries(students.map((s) => [s.id, status])));

    const submit = async () => {
        setSaving(true);

        try {
            await facultyPortalApi.mark({
                batchId: batch.id,
                date,
                records: students.map((s) => ({ studentId: s.id, status: statusOf(s.id) }))
            });

            toast.success(`Attendance saved for ${formatDate(date)}`);
            setMarks({});
            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, "Could not save attendance."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="card">
            <div className="toolbar">
                <input className="input" type="date" value={date} style={{ width: "auto" }}
                    max={todayISO()} onChange={(e) => { setDate(e.target.value); setMarks({}); }} aria-label="Attendance date" />
                <span className="toolbar-spacer" />
                <span className="muted">{students.length} students</span>
            </div>

            {students.length === 0 ? (
                <EmptyState icon="users" title="No students in this batch" message="Add students before marking attendance." />
            ) : !date ? (
                <EmptyState icon="calendar" title="Pick a date" />
            ) : existing ? (
                <>
                    <div className="card-body">
                        <Alert type="info">
                            Attendance for <strong>{formatDate(date)}</strong> has already been recorded and cannot be changed.
                        </Alert>
                    </div>
                    <DataTable
                        rows={existing.records}
                        rowKey={(r) => r.studentId}
                        pageSize={10}
                        columns={[
                            { header: "Student", render: (r) => <span className="cell-title">{studentMap[r.studentId]?.name || "Unknown student"}</span> },
                            { header: "Status", className: "actions", render: (r) => <Badge tone={r.status === "PRESENT" ? "success" : "danger"}>{r.status === "PRESENT" ? "Present" : "Absent"}</Badge> }
                        ]}
                    />
                </>
            ) : (
                <>
                    <div className="toolbar">
                        <span className="muted">
                            <strong>{students.length - absent}</strong> present · <strong>{absent}</strong> absent
                        </span>
                        <span className="toolbar-spacer" />
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("PRESENT")}>All present</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAll("ABSENT")}>All absent</button>
                    </div>

                    <DataTable
                        rows={students}
                        pageSize={50}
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
                                render: (s) => (
                                    <StatusToggle value={statusOf(s.id)} disabled={saving}
                                        onChange={(v) => setMarks((m) => ({ ...m, [s.id]: v }))} />
                                )
                            }
                        ]}
                    />

                    <div className="modal-foot" style={{ borderRadius: "0 0 12px 12px" }}>
                        <LoadingButton type="button" loading={saving} onClick={submit}>Save Attendance</LoadingButton>
                    </div>
                </>
            )}
        </div>
    );
}

/* ---------- Attendance records ---------- */
function RecordsTab({ students, sessions, studentMap }) {
    const [openSession, setOpenSession] = useState(null);

    const perStudent = useMemo(() => {
        const totals = {};

        students.forEach((s) => { totals[s.id] = { student: s, present: 0, total: 0 }; });

        sessions.forEach((session) =>
            session.records.forEach((r) => {
                if (!totals[r.studentId]) return;
                totals[r.studentId].total += 1;
                if (r.status === "PRESENT") totals[r.studentId].present += 1;
            })
        );

        return Object.values(totals);
    }, [students, sessions]);

    const marks = sessions.reduce((n, s) => n + s.records.length, 0);
    const present = sessions.reduce((n, s) => n + s.records.filter((r) => r.status === "PRESENT").length, 0);
    const overall = marks ? Math.round((present / marks) * 100) : null;

    return (
        <div className="stack" style={{ gap: 18 }}>
            <div className="grid grid-3">
                <StatCard icon="calendar" tone="primary" label="Sessions recorded" value={sessions.length} />
                <StatCard icon="users" tone="info" label="Students" value={students.length} />
                <StatCard icon="trending-up" tone="success" label="Overall attendance" value={overall === null ? "—" : `${overall}%`} />
            </div>

            <div className="card">
                <div className="card-head"><h3>Sessions</h3></div>
                <DataTable
                    rows={sessions}
                    pageSize={8}
                    empty={<EmptyState icon="calendar" title="No attendance recorded" message="Mark attendance to see records here." />}
                    columns={[
                        { header: "Date", render: (s) => <span className="cell-title">{formatDate(s.date)}</span> },
                        { header: "Present", className: "num", render: (s) => s.records.filter((r) => r.status === "PRESENT").length },
                        { header: "Absent", className: "num", render: (s) => s.records.filter((r) => r.status === "ABSENT").length },
                        {
                            header: "",
                            className: "actions",
                            render: (s) => <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpenSession(s)}>View</button>
                        }
                    ]}
                />
            </div>

            <div className="card">
                <div className="card-head"><h3>Student-wise attendance</h3></div>
                <DataTable
                    rows={perStudent}
                    pageSize={10}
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

            {openSession && (
                <Modal title={`Attendance – ${formatDate(openSession.date)}`} onClose={() => setOpenSession(null)}
                    footer={<button type="button" className="btn btn-primary" onClick={() => setOpenSession(null)}>Close</button>}>
                    <div className="card" style={{ boxShadow: "none" }}>
                        <DataTable
                            rows={openSession.records}
                            rowKey={(r) => r.studentId}
                            pageSize={10}
                            columns={[
                                { header: "Student", render: (r) => <span className="cell-title">{studentMap[r.studentId]?.name || "Unknown student"}</span> },
                                { header: "Status", className: "actions", render: (r) => <Badge tone={r.status === "PRESENT" ? "success" : "danger"}>{r.status === "PRESENT" ? "Present" : "Absent"}</Badge> }
                            ]}
                        />
                    </div>
                </Modal>
            )}
        </div>
    );
}

/* ---------- Page ---------- */
function FacultyBatchPage() {
    const { batchId } = useParams();
    const [tab, setTab] = useState("students");

    // Every call is checked on the server: a batch that is not yours answers 404
    const state = useAsync(
        () => Promise.all([
            facultyPortalApi.batches(),
            facultyPortalApi.students(batchId),
            facultyPortalApi.attendance(batchId)
        ]),
        [batchId]
    );

    const [batches, students, attendance] = state.data || [[], [], []];
    const batch = batches.find((b) => b.id === batchId) || null;
    const studentMap = useMemo(() => indexById(students), [students]);

    const sessions = useMemo(
        () => [...attendance].sort((a, b) => b.date.localeCompare(a.date)),
        [attendance]
    );

    const back = (
        <Link to="/faculty" className="btn btn-secondary" style={{ textDecoration: "none" }}>
            <Icon name="arrow-left" size={16} /> My batches
        </Link>
    );

    const tabButton = (key, label) => (
        <button type="button" role="tab" aria-selected={tab === key}
            className={`tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}
        </button>
    );

    return (
        <div className="page">
            <PageHeader
                title={batch ? batch.name : "Batch"}
                subtitle={batch ? [batch.schedule, batch.duration].filter(Boolean).join(" · ") || "Students and attendance" : "Students and attendance"}
                actions={back}
            />

            {state.loading && !state.data ? (
                <div className="card"><PageLoader label="Loading batch..." /></div>
            ) : state.error && !state.data ? (
                <div className="card"><ErrorState message={state.error} onRetry={state.reload} /></div>
            ) : !batch ? (
                <div className="card"><EmptyState icon="layers" title="Batch not found" message="This batch is not assigned to you." action={back} /></div>
            ) : (
                <>
                    <div className="tabs" role="tablist">
                        {tabButton("students", `Students (${students.length})`)}
                        {tabButton("mark", "Mark Attendance")}
                        {tabButton("records", "Attendance Records")}
                    </div>

                    {tab === "students" && <StudentsTab students={students} />}
                    {tab === "mark" && (
                        <MarkTab batch={batch} students={students} sessions={sessions}
                            studentMap={studentMap} onSaved={state.reload} />
                    )}
                    {tab === "records" && <RecordsTab students={students} sessions={sessions} studentMap={studentMap} />}
                </>
            )}
        </div>
    );
}

export default FacultyBatchPage;
