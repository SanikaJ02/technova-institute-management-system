import { Link } from "react-router-dom";
import useStudentData from "../../hooks/useStudentData";
import ApplicationCard from "../../components/admission/ApplicationCard";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/Misc";

function ApplicationsPage() {
    const { loading, error, reload, applications } = useStudentData();

    return (
        <div className="page">
            <PageHeader title="My Applications" subtitle="Track the status of your admission applications" />

            {loading ? (
                <div className="card"><PageLoader label="Loading applications..." /></div>
            ) : error ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : applications.length === 0 ? (
                <div className="card">
                    <EmptyState icon="clipboard" title="No applications yet"
                        message="Browse the open batches and apply for admission."
                        action={<Link to="/student/batches" className="btn btn-primary" style={{ textDecoration: "none" }}>Browse batches</Link>} />
                </div>
            ) : (
                <div className="grid grid-2">
                    {applications.map((a) => <ApplicationCard key={a.id} application={a} />)}
                </div>
            )}
        </div>
    );
}

export default ApplicationsPage;
