import { useMemo, useState } from "react";
import useStudentData from "../../hooks/useStudentData";
import { applicationState } from "../../utils/admission";
import BatchCard from "../../components/admission/BatchCard";
import { Alert, EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { PageHeader, SearchBox } from "../../components/ui/Misc";

function BatchesPage() {
    const { loading, error, reload, batches, applications } = useStudentData();
    const [search, setSearch] = useState("");

    const enrolled = applications.some((a) => a.status === "APPROVED");

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q
            ? batches.filter((b) => b.name.toLowerCase().includes(q) || b.facultyName.toLowerCase().includes(q))
            : batches;
    }, [batches, search]);

    return (
        <div className="page">
            <PageHeader title="Available Batches" subtitle="Browse our batches, check the syllabus and fees, and apply to the ones that are open" />

            {loading ? (
                <div className="card"><PageLoader label="Loading batches..." /></div>
            ) : error ? (
                <div className="card"><ErrorState message={error} onRetry={reload} /></div>
            ) : (
                <>
                    {enrolled && (
                        <Alert type="info">You are already admitted to a batch, so new applications are disabled.</Alert>
                    )}

                    <div className="card">
                        <div className="toolbar" style={{ borderBottom: 0 }}>
                            <SearchBox value={search} onChange={setSearch} placeholder="Search batches or faculty" />
                            <span className="toolbar-spacer" />
                            <span className="muted">{visible.length} batch{visible.length === 1 ? "" : "es"}</span>
                        </div>
                    </div>

                    {visible.length === 0 ? (
                        <div className="card">
                            <EmptyState icon="book-open"
                                title={batches.length === 0 ? "No batches yet" : "No matching batches"}
                                message={batches.length === 0
                                    ? "New batches will appear here as soon as the institute adds them."
                                    : "Try a different search."} />
                        </div>
                    ) : (
                        <div className="batch-grid">
                            {visible.map((b) => (
                                <BatchCard key={b.id} batch={b} state={applicationState(b.id, applications)} />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default BatchesPage;
