import { Link, useParams } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import {
    attendanceApi, batchApi, facultyApi, paymentApi, studentApi
} from "../../services/endpoints";
import { formatCurrency, formatDate, paymentModeLabel } from "../../utils/format";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Avatar, Badge, FeeStatusBadge, IdChip, PageHeader, StatCard } from "../../components/ui/Misc";

// There is no GET /student/{id} endpoint, so the student is found in the
// full list; everything else uses the dedicated endpoints.
async function loadStudentDetails(studentId) {
    const [students, batches, faculty] = await Promise.all([
        studentApi.list(),
        batchApi.list(),
        facultyApi.list()
    ]);

    const student = students.find((s) => s.id === studentId);

    if (!student) throw new Error("Student not found. They may have been deleted.");

    const batch = batches.find((b) => b.id === student.batchId) || null;
    const teacher = batch ? faculty.find((f) => f.id === batch.facultyId) || null : null;

    const [payments, paid, remaining, attendance] = await Promise.all([
        paymentApi.byStudent(student.id),
        student.batchId ? paymentApi.totalPaid(student.id, student.batchId) : 0,
        student.batchId ? paymentApi.remaining(student.id, student.batchId) : 0,
        student.batchId ? attendanceApi.byBatch(student.batchId) : []
    ]);

    // This student's attendance across all sessions of the batch
    const sessions = attendance
        .map((a) => ({
            date: a.date,
            status: a.records.find((r) => r.studentId === student.id)?.status || null
        }))
        .filter((s) => s.status)
        .sort((a, b) => b.date.localeCompare(a.date));

    return { student, batch, teacher, payments, paid, remaining, sessions };
}

function StudentDetailsPage() {
    const { studentId } = useParams();

    const { data, loading, error, reload } = useAsync(() => loadStudentDetails(studentId), [studentId]);

    const back = (
        <Link to="/admin/students" className="btn btn-secondary">
            <Icon name="arrow-left" size={16} /> Back to students
        </Link>
    );

    if (loading && !data) return <div className="page"><PageLoader label="Loading student..." /></div>;

    if (error && !data) {
        return (
            <div className="page">
                <PageHeader title="Student Details" actions={back} />
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            </div>
        );
    }

    const { student, batch, teacher, payments, paid, remaining, sessions } = data;

    const totalFees = batch?.fees ?? paid + remaining;
    const percentPaid = totalFees > 0 ? Math.min(100, Math.round((paid / totalFees) * 100)) : 0;

    const present = sessions.filter((s) => s.status === "PRESENT").length;
    const attendancePct = sessions.length ? Math.round((present / sessions.length) * 100) : null;

    const sortedPayments = [...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

    return (
        <div className="page">
            <PageHeader
                title={student.name}
                subtitle="Student profile, fees and attendance"
                actions={back}
            />

            <div className="grid grid-4">
                <StatCard icon="layers" tone="primary" label="Batch" value={batch?.name || "—"} sub={teacher ? `Faculty: ${teacher.name}` : "No faculty assigned"} />
                <StatCard icon="credit-card" tone="info" label="Total fees" value={formatCurrency(totalFees)} />
                <StatCard icon="check-circle" tone="success" label="Paid" value={formatCurrency(paid)} sub={`${percentPaid}% of fees`} />
                <StatCard icon="clock" tone={remaining > 0 ? "warning" : "success"} label="Remaining" value={formatCurrency(remaining)} sub={remaining > 0 ? "Pending" : "Fully paid"} />
            </div>

            <div className="grid grid-main">
                <div className="card">
                    <div className="card-head">
                        <div>
                            <h3>Payment history</h3>
                            <div className="sub">{sortedPayments.length} payment{sortedPayments.length === 1 ? "" : "s"} recorded</div>
                        </div>
                        <FeeStatusBadge paid={paid} total={totalFees} />
                    </div>

                    <div className="card-body" style={{ paddingBottom: 6 }}>
                        <div className="progress green" aria-label={`${percentPaid}% paid`}>
                            <span style={{ width: `${percentPaid}%` }} />
                        </div>
                    </div>

                    <DataTable
                        pageSize={6}
                        rows={sortedPayments}
                        empty={<EmptyState icon="credit-card" title="No payments yet" message="Payments recorded for this student will appear here." />}
                        columns={[
                            { header: "Date", render: (p) => formatDate(p.paymentDate) },
                            { header: "Mode", render: (p) => <Badge tone="primary">{paymentModeLabel(p.paymentMode)}</Badge> },
                            { header: "Transaction ID", render: (p) => p.transactionId ? <span className="mono">{p.transactionId}</span> : <span className="muted">—</span> },
                            { header: "Amount", className: "num", render: (p) => <strong>{formatCurrency(p.amount)}</strong> }
                        ]}
                    />
                </div>

                <div className="stack">
                    <div className="card card-pad">
                        <div className="row" style={{ marginBottom: 14 }}>
                            <Avatar name={student.name} />
                            <div>
                                <div className="cell-title">{student.name}</div>
                                <div className="cell-sub">Student</div>
                            </div>
                        </div>
                        <dl className="kv">
                            <dt>Email</dt><dd>{student.email}</dd>
                            <dt>Phone</dt><dd>{student.phone}</dd>
                            <dt>Batch</dt><dd>{batch?.name || "—"}</dd>
                            <dt>Student ID</dt><dd><IdChip id={student.id} /></dd>
                        </dl>
                    </div>

                    <div className="card">
                        <div className="card-head">
                            <div>
                                <h3>Attendance</h3>
                                <div className="sub">
                                    {attendancePct === null
                                        ? "No sessions recorded"
                                        : `${present} of ${sessions.length} sessions present (${attendancePct}%)`}
                                </div>
                            </div>
                        </div>

                        {sessions.length === 0 ? (
                            <EmptyState icon="calendar" title="No attendance yet" />
                        ) : (
                            <ul className="activity-list" style={{ maxHeight: 280, overflowY: "auto" }}>
                                {sessions.slice(0, 15).map((s) => (
                                    <li key={s.date} className="activity-item" style={{ alignItems: "center" }}>
                                        <div className="txt">{formatDate(s.date)}</div>
                                        <Badge tone={s.status === "PRESENT" ? "success" : "danger"}>
                                            {s.status === "PRESENT" ? "Present" : "Absent"}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default StudentDetailsPage;
