
import { useMemo } from "react";
import { Link } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import { batchApi, facultyApi, paymentApi, studentApi } from "../../services/endpoints";
import { indexById, idToDate } from "../../utils/ids";
import { formatCurrency, formatDate, parseLocalDate, paymentModeLabel, timeAgo } from "../../utils/format";
import Icon from "../../components/ui/Icon";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { PageHeader, StatCard } from "../../components/ui/Misc";

const MONTHS_SHOWN = 6;

// Collections per month for the last N months (by payment date)
function monthlyCollections(payments) {
    const now = new Date();
    const buckets = [];

    for (let i = MONTHS_SHOWN - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        buckets.push({
            key: `${d.getFullYear()}-${d.getMonth()}`,
            label: d.toLocaleDateString("en-IN", { month: "short" }),
            total: 0
        });
    }

    payments.forEach((p) => {
        const d = parseLocalDate(p.paymentDate);
        if (!d) return;

        const bucket = buckets.find((b) => b.key === `${d.getFullYear()}-${d.getMonth()}`);
        if (bucket) bucket.total += p.amount;
    });

    return buckets;
}

// The backend has no activity log, so recent activity is built from the
// newest real records. A record's creation time comes from its ObjectId; the
// payment date is the fallback.
function buildActivity({ students, faculty, batches, payments, studentMap, batchMap }) {
    const items = [];

    students.forEach((s) =>
        items.push({
            key: `s-${s.id}`, icon: "users", tone: "primary", at: idToDate(s.id),
            text: <><strong>{s.name}</strong> enrolled in {batchMap[s.batchId]?.name || "a batch"}</>
        })
    );

    faculty.forEach((f) =>
        items.push({
            key: `f-${f.id}`, icon: "user-check", tone: "info", at: idToDate(f.id),
            text: <><strong>{f.name}</strong> joined as faculty ({f.specialization})</>
        })
    );

    batches.forEach((b) =>
        items.push({
            key: `b-${b.id}`, icon: "layers", tone: "warning", at: idToDate(b.id),
            text: <>Batch <strong>{b.name}</strong> was created</>
        })
    );

    payments.forEach((p) =>
        items.push({
            key: `p-${p.id}`, icon: "credit-card", tone: "success",
            at: idToDate(p.id) || parseLocalDate(p.paymentDate),
            text: <><strong>{studentMap[p.studentId]?.name || "A student"}</strong> paid {formatCurrency(p.amount)} via {paymentModeLabel(p.paymentMode)}</>
        })
    );

    return items
        .sort((a, b) => (b.at?.getTime() || 0) - (a.at?.getTime() || 0))
        .slice(0, 8);
}

function AdminDashboard() {

    const { data, loading, error, reload } = useAsync(
        () => Promise.all([
            studentApi.list(),
            facultyApi.list(),
            batchApi.list(),
            paymentApi.list()
        ]),
        []
    );

    const [students, faculty, batches, payments] = data || [[], [], [], []];

    const stats = useMemo(() => {
        const batchMap = indexById(batches);
        const studentMap = indexById(students);

        const collected = payments.reduce((sum, p) => sum + p.amount, 0);
        const expected = students.reduce((sum, s) => sum + (batchMap[s.batchId]?.fees || 0), 0);

        const perBatch = batches
            .map((b) => ({ id: b.id, name: b.name, count: students.filter((s) => s.batchId === b.id).length }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);

        return {
            collected,
            expected,
            pending: Math.max(expected - collected, 0),
            percent: expected ? Math.min(100, Math.round((collected / expected) * 100)) : 0,
            perBatch,
            maxBatch: Math.max(1, ...perBatch.map((b) => b.count)),
            months: monthlyCollections(payments),
            activity: buildActivity({ students, faculty, batches, payments, studentMap, batchMap })
        };
    }, [students, faculty, batches, payments]);

    const maxMonth = Math.max(1, ...stats.months.map((m) => m.total));

    return (
        <div className="page">

            <PageHeader
                title="Welcome to Admin Dashboard!"
                subtitle="Manage your institute, students, faculty and daily activities from one place."
                actions={
                    <button type="button" className="btn btn-secondary" onClick={reload} disabled={loading}>
                        <Icon name="refresh" size={16} /> Refresh
                    </button>
                }
            />

            {loading && !data ? (
                <div className="card"><PageLoader label="Loading dashboard data..." /></div>
            ) : error && !data ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    {/* Summary Cards */}
                    <section className="grid grid-4" aria-label="Institute overview">
                        <StatCard icon="users" tone="primary" label="Total Students" value={students.length} sub="Registered students" />
                        <StatCard icon="user-check" tone="info" label="Total Faculty" value={faculty.length} sub="Institute faculty members" />
                        <StatCard icon="layers" tone="warning" label="Total Batches" value={batches.length} sub="Available training batches" />
                        <StatCard icon="credit-card" tone="success" label="Total Payments" value={payments.length} sub={`${formatCurrency(stats.collected)} collected`} />
                    </section>

                    <div className="grid grid-main">
                        {/* Fee collection + chart */}
                        <div className="card">
                            <div className="card-head">
                                <div>
                                    <h3>Fee collection</h3>
                                    <div className="sub">Collections over the last {MONTHS_SHOWN} months</div>
                                </div>
                                <Link to="/admin/payments" className="btn btn-secondary btn-sm">View payments</Link>
                            </div>

                            <div className="card-body">
                                <div className="grid grid-3" style={{ marginBottom: 18 }}>
                                    <div><div className="stat-label">Collected</div><div className="stat-value" style={{ fontSize: 20, color: "var(--success)" }}>{formatCurrency(stats.collected)}</div></div>
                                    <div><div className="stat-label">Remaining</div><div className="stat-value" style={{ fontSize: 20, color: "var(--warning)" }}>{formatCurrency(stats.pending)}</div></div>
                                    <div><div className="stat-label">Total fees</div><div className="stat-value" style={{ fontSize: 20 }}>{formatCurrency(stats.expected)}</div></div>
                                </div>

                                <div className="progress green" aria-label={`${stats.percent}% of fees collected`}>
                                    <span style={{ width: `${stats.percent}%` }} />
                                </div>
                                <div className="muted" style={{ fontSize: 12.5, margin: "6px 0 18px" }}>{stats.percent}% of total fees collected</div>

                                <div className="bar-chart" role="img" aria-label="Monthly fee collections">
                                    {stats.months.map((m) => (
                                        <div className="bar-col" key={m.key}>
                                            <span className="bar-val">{m.total ? formatCurrency(m.total) : ""}</span>
                                            <div className={`bar ${m.total ? "" : "zero"}`} style={{ height: `${(m.total / maxMonth) * 100}%` }} />
                                            <span className="bar-lbl">{m.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Students per batch */}
                        <div className="card">
                            <div className="card-head">
                                <div>
                                    <h3>Students per batch</h3>
                                    <div className="sub">Largest batches</div>
                                </div>
                                <Link to="/admin/batches" className="btn btn-secondary btn-sm">Batches</Link>
                            </div>

                            {stats.perBatch.length === 0 ? (
                                <EmptyState icon="layers" title="No batches yet" />
                            ) : (
                                <div className="card-body stack" style={{ gap: 16 }}>
                                    {stats.perBatch.map((b) => (
                                        <div className="hbar-row" key={b.id}>
                                            <span className="name" title={b.name}>{b.name}</span>
                                            <div className="progress"><span style={{ width: `${(b.count / stats.maxBatch) * 100}%` }} /></div>
                                            <span className="count">{b.count}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Recent Activity */}
                    <section className="card" aria-label="Recent activity">
                        <div className="card-head">
                            <div>
                                <h3>Recent Activity</h3>
                                <div className="sub">Latest students, faculty, batches and payments</div>
                            </div>
                            <Icon name="activity" size={20} />
                        </div>

                        {stats.activity.length === 0 ? (
                            <EmptyState icon="activity" title="No activity yet"
                                message="New students, batches and payments will appear here as you add them." />
                        ) : (
                            <ul className="activity-list">
                                {stats.activity.map((item) => (
                                    <li className="activity-item" key={item.key}>
                                        <div className={`stat-icon tone-${item.tone}`}><Icon name={item.icon} size={18} /></div>
                                        <div className="txt">{item.text}</div>
                                        <div className="when" title={item.at ? formatDate(item.at) : ""}>{timeAgo(item.at)}</div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </>
            )}

        </div>
    );
}

export default AdminDashboard;
