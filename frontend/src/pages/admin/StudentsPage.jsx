import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAsync from "../../hooks/useAsync";
import { batchApi, studentApi } from "../../services/endpoints";
import { getErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { indexById } from "../../utils/ids";
import DataTable from "../../components/ui/DataTable";
import Icon from "../../components/ui/Icon";
import { ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { Avatar, PageHeader, SearchBox } from "../../components/ui/Misc";

function StudentsPage() {
    const toast = useToast();

    const { data, loading, error, reload } = useAsync(
        () => Promise.all([studentApi.list(), batchApi.list()]),
        []
    );

    const [search, setSearch] = useState("");
    const [batchFilter, setBatchFilter] = useState("");
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [students, batches] = data || [[], []];
    const batchMap = useMemo(() => indexById(batches), [batches]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();

        return students.filter((s) => {
            if (batchFilter && s.batchId !== batchFilter) return false;
            if (!q) return true;

            return (
                s.name.toLowerCase().includes(q) ||
                s.email.toLowerCase().includes(q) ||
                s.phone.toLowerCase().includes(q)
            );
        });
    }, [students, search, batchFilter]);

    const confirmDelete = async () => {
        setDeleting(true);

        try {
            await studentApi.remove(toDelete.id);
            toast.success(`${toDelete.name} was deleted`);
            setToDelete(null);
            reload();
        } catch (err) {
            // e.g. "Cannot delete student because payment records exist"
            toast.error(getErrorMessage(err, "Could not delete the student."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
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
        { header: "Phone", render: (s) => s.phone },
        {
            header: "Batch",
            render: (s) => batchMap[s.batchId]?.name || <span className="muted">Unknown batch</span>
        },
        {
            header: "",
            className: "actions",
            render: (s) => (
                <>
                    {s.id ? (
                        <Link to={`/admin/students/${s.id}`} className="icon-btn" title="View details" aria-label={`View ${s.name}`}>
                            <Icon name="eye" size={18} />
                        </Link>
                    ) : null}
                    <button
                        type="button"
                        className="icon-btn danger"
                        title="Delete student"
                        aria-label={`Delete ${s.name}`}
                        disabled={!s.id}
                        onClick={() => setToDelete(s)}
                    >
                        <Icon name="trash" size={18} />
                    </button>
                </>
            )
        }
    ];

    return (
        <div className="page">
            <PageHeader
                title="Students"
                subtitle="Students join through admission approval. Review them and their batches here."
            />

            <div className="card">
                <div className="toolbar">
                    <SearchBox value={search} onChange={setSearch} placeholder="Search by name, email or phone" />

                    <select
                        className="select"
                        value={batchFilter}
                        onChange={(e) => setBatchFilter(e.target.value)}
                        aria-label="Filter by batch"
                    >
                        <option value="">All batches</option>
                        {batches.map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                    </select>

                    <span className="toolbar-spacer" />
                    <span className="muted">{rows.length} student{rows.length === 1 ? "" : "s"}</span>
                </div>

                {loading && !data ? (
                    <PageLoader label="Loading students..." />
                ) : error && !data ? (
                    <ErrorState message={error} onRetry={reload} />
                ) : (
                    <DataTable
                        columns={columns}
                        rows={rows}
                        empty={
                            <EmptyState
                                icon="users"
                                title={students.length === 0 ? "No students yet" : "No matching students"}
                                message={
                                    students.length === 0
                                        ? "Students appear here once their admission is approved."
                                        : "Try a different search or batch filter."
                                }
                            />
                        }
                    />
                )}
            </div>

            {toDelete && (
                <ConfirmDialog
                    title="Delete student?"
                    message={`This permanently removes ${toDelete.name} and unlinks their login (the person can still sign in and apply again). Students with payment or attendance records cannot be deleted.`}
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

export default StudentsPage;
