import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useAsync from "../../hooks/useAsync";
import useStudentData from "../../hooks/useStudentData";
import { studentPortalApi } from "../../services/endpoints";
import { applicationState } from "../../utils/admission";
import { formatCurrency, formatDate, syllabusTopics } from "../../utils/format";
import BatchCard from "../../components/admission/BatchCard";
import ApplicationCard from "../../components/admission/ApplicationCard";
import Icon from "../../components/ui/Icon";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Badge, FeeStatusBadge, PageHeader, StatCard } from "../../components/ui/Misc";

/* ---------- Fees: read-only now, online payment later ---------- */
function FeeSummaryCard({ summary }) {
    const { totalFees, feesPaid, feesRemaining, payments } = summary;
    const pct = totalFees > 0 ? Math.min(100, Math.round((feesPaid / totalFees) * 100)) : 0;

    return (
        <div className="card card-pad" aria-label="Fee summary">
            <div className="row" style={{ justifyContent: "space-between" }}>
                <h3 style={{ fontSize: 16 }}>Fee summary</h3>
                <FeeStatusBadge paid={feesPaid} total={totalFees} />
            </div>

            <div className="fee-split">
                <div><div className="stat-label">Total</div><div className="figure">{formatCurrency(totalFees)}</div></div>
                <div><div className="stat-label">Paid</div><div className="figure" style={{ color: "var(--success)" }}>{formatCurrency(feesPaid)}</div></div>
                <div><div className="stat-label">Remaining</div><div className="figure">{formatCurrency(feesRemaining)}</div></div>
            </div>

            <div className="progress green" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
                aria-label="Fees paid"><span style={{ width: `${pct}%` }} /></div>

            {payments.length > 0 && (
                <div className="stack" style={{ gap: 6, marginTop: 14, fontSize: 13.5 }}>
                    <div className="stat-label">Payments received</div>
                    {payments.slice(0, 3).map((p, i) => (
                        <div key={i} className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
                            <span className="muted">{formatDate(p.paymentDate)} · {p.paymentMode.replace("_", " ")}</span>
                            <strong>{formatCurrency(p.amount)}</strong>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-secondary" disabled
                    title="Online payment is not available yet">
                    <Icon name="credit-card" size={16} /> Pay Online (coming soon)
                </button>
                <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
                    For now, please pay at the institute office. Your payments appear here once recorded.
                </p>
            </div>
        </div>
    );
}

/* ---------- My attendance % ---------- */
function AttendanceCard({ summary }) {
    const { attendancePercent: pct, sessionsTotal, sessionsPresent, sessionsAbsent } = summary;
    const tone = pct === null ? "" : pct >= 75 ? "good" : pct >= 60 ? "warn" : "low";

    return (
        <div className="card card-pad" aria-label="My attendance">
            <h3 style={{ fontSize: 16, marginBottom: 14 }}>My attendance</h3>

            {pct === null ? (
                <p className="muted">No attendance has been recorded for you yet. It will show up here after your first class.</p>
            ) : (
                <div className="ring-wrap">
                    <div className={`ring ${tone}`} style={{ "--pct": pct }} role="img" aria-label={`${pct} percent attendance`}>
                        <span>{pct}%</span>
                    </div>
                    <div className="stack" style={{ gap: 6, fontSize: 14 }}>
                        <div><Badge tone="success">{sessionsPresent}</Badge> <span className="muted">present</span></div>
                        <div><Badge tone="danger">{sessionsAbsent}</Badge> <span className="muted">absent</span></div>
                        <div className="muted" style={{ fontSize: 13 }}>out of {sessionsTotal} class{sessionsTotal === 1 ? "" : "es"}</div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ---------- Enrolled batch: schedule, syllabus, fees, attendance ---------- */
function MyBatchSection({ summary }) {
    const [showSyllabus, setShowSyllabus] = useState(false);
    const topics = syllabusTopics(summary.syllabus);

    return (
        <section className="stack" style={{ gap: 14 }} aria-label="My batch">
            <div className="card card-pad admitted-card">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                        <div className="stat-label">Your batch</div>
                        <h2 style={{ fontSize: 22, marginTop: 4 }}>{summary.batchName}</h2>
                        <div className="muted" style={{ marginTop: 4 }}>
                            Faculty: {summary.facultyName || "To be announced"}
                        </div>
                    </div>
                    <Badge tone="success">Enrolled</Badge>
                </div>

                <dl className="kv" style={{ marginTop: 16, gridTemplateColumns: "110px minmax(0, 1fr)" }}>
                    <dt>Schedule</dt><dd>{summary.schedule || "To be announced"}</dd>
                    <dt>Start date</dt><dd>{summary.startDate ? formatDate(summary.startDate) : "To be announced"}</dd>
                    <dt>Duration</dt><dd>{summary.duration || "To be announced"}</dd>
                </dl>

                {topics.length > 0 && (
                    <div style={{ marginTop: 14 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowSyllabus((v) => !v)}
                            aria-expanded={showSyllabus}>
                            <Icon name="book-open" size={15} /> {showSyllabus ? "Hide syllabus" : "View syllabus"}
                        </button>

                        {showSyllabus && (
                            <ol className="syllabus-list compact" style={{ marginTop: 14 }}>
                                {topics.map((t, i) => <li key={i}>{t}</li>)}
                            </ol>
                        )}
                    </div>
                )}
            </div>

            <div className="grid grid-2">
                <FeeSummaryCard summary={summary} />
                <AttendanceCard summary={summary} />
            </div>
        </section>
    );
}

function StudentDashboard() {
    const { name, email } = useAuth();
    const { loading, error, reload, batches, openBatches, applications } = useStudentData();
    const summary = useAsync(() => studentPortalApi.summary(), []);

    const displayName = name || email;
    const enrolledApplication = applications.find((a) => a.status === "APPROVED") || null;
    const pending = applications.filter((a) => a.status === "PENDING").length;
    const enrolledSummary = summary.data?.enrolled ? summary.data : null;

    const refresh = () => {
        reload();
        summary.reload();
    };

    return (
        <div className="page">
            <PageHeader
                title={`Welcome, ${displayName}!`}
                subtitle="Explore our training batches and track your admission."
                actions={
                    <button type="button" className="btn btn-secondary" onClick={refresh} disabled={loading}>
                        <Icon name="refresh" size={16} /> Refresh
                    </button>
                }
            />

            {loading ? (
                <div className="card"><PageLoader label="Loading your dashboard..." /></div>
            ) : error ? (
                <div className="card"><ErrorState message={error} onRetry={refresh} /></div>
            ) : (
                <>
                    <section className="grid grid-4" aria-label="Overview">
                        <StatCard icon="book-open" tone="primary" label="Open batches" value={openBatches.length} sub="Accepting admissions" />
                        <StatCard icon="clipboard" tone="info" label="My applications" value={applications.length} />
                        <StatCard icon="clock" tone="warning" label="Pending review" value={pending} />
                        <StatCard
                            icon={enrolledApplication ? "check-circle" : "user-check"}
                            tone={enrolledApplication ? "success" : "primary"}
                            label="Admission"
                            value={enrolledApplication ? "Admitted" : "Not yet"}
                            sub={enrolledApplication ? enrolledApplication.batchName : "Apply to a batch below"}
                        />
                    </section>

                    {enrolledSummary ? (
                        <MyBatchSection summary={enrolledSummary} />
                    ) : enrolledApplication && summary.loading ? (
                        <div className="card"><PageLoader label="Loading your batch..." /></div>
                    ) : enrolledApplication ? (
                        // The summary could not be loaded - still show the batch from the application
                        <section className="card card-pad admitted-card" aria-label="My batch">
                            <div className="stat-label">Your batch</div>
                            <h2 style={{ fontSize: 22, marginTop: 4 }}>{enrolledApplication.batchName}</h2>
                            <div className="muted" style={{ marginTop: 4 }}>
                                Faculty: {enrolledApplication.facultyName || "To be announced"} · Fees {formatCurrency(enrolledApplication.batchFees)}
                            </div>
                            {summary.error && <div style={{ marginTop: 12 }}><Alert type="warning">{summary.error}</Alert></div>}
                        </section>
                    ) : null}

                    <section aria-label="My applications" className="stack" style={{ gap: 14 }}>
                        <div className="row" style={{ justifyContent: "space-between" }}>
                            <h2 style={{ fontSize: 18 }}>My Applications</h2>
                            {applications.length > 0 && <Link to="/student/applications">View all</Link>}
                        </div>

                        {applications.length === 0 ? (
                            <div className="card">
                                <EmptyState icon="clipboard" title="No applications yet"
                                    message="Choose a batch below and apply for admission." />
                            </div>
                        ) : (
                            <div className="grid grid-2">
                                {applications.slice(0, 2).map((a) => <ApplicationCard key={a.id} application={a} />)}
                            </div>
                        )}
                    </section>

                    <section aria-label="Available batches" className="stack" style={{ gap: 14 }}>
                        <div className="row" style={{ justifyContent: "space-between" }}>
                            <h2 style={{ fontSize: 18 }}>Available Batches</h2>
                            {batches.length > 0 && <Link to="/student/batches">View all</Link>}
                        </div>

                        {enrolledApplication && (
                            <Alert type="info">
                                You are already admitted to a batch, so new applications are disabled.
                            </Alert>
                        )}

                        {batches.length === 0 ? (
                            <div className="card">
                                <EmptyState icon="book-open" title="No batches yet"
                                    message="New batches will appear here as soon as the institute adds them." />
                            </div>
                        ) : (
                            <div className="batch-grid">
                                {batches.slice(0, 6).map((b) => (
                                    <BatchCard key={b.id} batch={b} state={applicationState(b.id, applications)} />
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}

export default StudentDashboard;
