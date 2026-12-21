import { Link } from "react-router-dom";
import Icon from "../ui/Icon";
import { Modal } from "../ui/Modal";
import { Badge } from "../ui/Misc";
import { formatCurrency, formatDate, syllabusTopics } from "../../utils/format";

// Read-only "View details" popup for a batch: fees, faculty, schedule and syllabus.
// `action` is an optional footer button (e.g. Apply Now).
function BatchDetailsModal({ batch, onClose, action, hideStatus = false }) {
    const topics = syllabusTopics(batch.syllabus);

    return (
        <Modal
            title={batch.name}
            subtitle="Batch details"
            size="wide"
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
                    {action}
                </>
            }
        >
            {!hideStatus && (
                <div className="row" style={{ marginBottom: 14 }}>
                    {batch.admissionOpen
                        ? <Badge tone="success">Admissions open</Badge>
                        : <Badge tone="danger">Batch full</Badge>}
                </div>
            )}

            <dl className="kv" style={{ marginBottom: 20 }}>
                <dt>Course fees</dt><dd>{formatCurrency(batch.fees)}</dd>
                <dt>Faculty</dt><dd>{batch.facultyName || "To be announced"}</dd>
                <dt>Schedule</dt><dd>{batch.schedule || "To be announced"}</dd>
                <dt>Start date</dt><dd>{batch.startDate ? formatDate(batch.startDate) : "To be announced"}</dd>
                <dt>Duration</dt><dd>{batch.duration || "To be announced"}</dd>
            </dl>

            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Syllabus</h3>

            {topics.length === 0 ? (
                <p className="muted">The syllabus for this batch will be published soon.</p>
            ) : (
                <ol className="syllabus-list">
                    {topics.map((topic, i) => <li key={i}>{topic}</li>)}
                </ol>
            )}
        </Modal>
    );
}

// Footer button used by the batch cards / dashboards
export function ApplyAction({ batch, state }) {
    const { enrolled, active, rejected } = state;

    if (enrolled) return <button type="button" className="btn btn-secondary" disabled>Already enrolled</button>;
    if (active) return <button type="button" className="btn btn-secondary" disabled>Application pending</button>;
    if (!batch.admissionOpen) return <button type="button" className="btn btn-secondary" disabled>Batch full</button>;

    return (
        <Link to={`/student/apply/${batch.id}`} className="btn btn-primary" style={{ textDecoration: "none" }}>
            <Icon name="send" size={16} /> {rejected ? "Apply Again" : "Apply Now"}
        </Link>
    );
}

export default BatchDetailsModal;
