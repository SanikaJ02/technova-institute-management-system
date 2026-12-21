import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useAsync from "../../hooks/useAsync";
import { facultyPortalApi } from "../../services/endpoints";
import { formatDate, syllabusTopics } from "../../utils/format";
import Icon from "../../components/ui/Icon";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { PageHeader, StatCard } from "../../components/ui/Misc";

// The faculty dashboard only ever shows the logged-in faculty member's own
// batches (GET /faculty-portal/batches - the server uses the login identity).
function FacultyDashboard() {
    const { name, email } = useAuth();
    const { data, loading, error, reload } = useAsync(() => facultyPortalApi.batches(), []);

    const batches = data || [];
    const totalStudents = batches.reduce((n, b) => n + b.studentCount, 0);

    return (
        <div className="page">
            <PageHeader
                title={`Welcome, ${name || "Faculty"}!`}
                subtitle={`Signed in as ${email}`}
                actions={
                    <button type="button" className="btn btn-secondary" onClick={reload} disabled={loading}>
                        <Icon name="refresh" size={16} /> Refresh
                    </button>
                }
            />

            {loading && !data ? (
                <div className="card"><PageLoader label="Loading your batches..." /></div>
            ) : error && !data ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    <section className="grid grid-3" aria-label="Overview">
                        <StatCard icon="layers" tone="primary" label="My batches" value={batches.length} />
                        <StatCard icon="users" tone="info" label="My students" value={totalStudents} sub="Across all my batches" />
                        <StatCard icon="calendar" tone="success" label="Attendance" value="Mark & review" sub="Open a batch below" />
                    </section>

                    <section className="stack" style={{ gap: 14 }} aria-label="My batches">
                        <h2 style={{ fontSize: 18 }}>My Batches</h2>

                        {batches.length === 0 ? (
                            <div className="card">
                                <EmptyState icon="layers" title="No batches assigned yet"
                                    message="When the administrator assigns you to a batch, it will appear here." />
                            </div>
                        ) : (
                            <div className="batch-grid">
                                {batches.map((b) => (
                                    <div key={b.id} className="card batch-card">
                                        <h3>{b.name}</h3>

                                        <div className="batch-meta">
                                            <div><Icon name="users" size={16} /> {b.studentCount} student{b.studentCount === 1 ? "" : "s"}</div>
                                            {b.schedule && <div><Icon name="clock" size={16} /> {b.schedule}</div>}
                                            {b.startDate && <div><Icon name="calendar" size={16} /> Starts {formatDate(b.startDate)}</div>}
                                            {b.duration && <div><Icon name="layers" size={16} /> {b.duration}</div>}
                                            {b.syllabus && <div><Icon name="book-open" size={16} /> {syllabusTopics(b.syllabus).length} syllabus topics</div>}
                                        </div>

                                        <div className="batch-actions">
                                            <Link to={`/faculty/batches/${b.id}`} className="btn btn-primary" style={{ textDecoration: "none" }}>
                                                <Icon name="clipboard" size={16} /> Open batch
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}

export default FacultyDashboard;
