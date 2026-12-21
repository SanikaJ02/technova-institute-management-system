import { useState } from "react";
import Icon from "../ui/Icon";
import { Badge } from "../ui/Misc";
import BatchDetailsModal, { ApplyAction } from "./BatchDetailsModal";
import { formatCurrency, formatDate, syllabusTopics } from "../../utils/format";

// Card for a batch the student can see. Open batches can be applied to;
// full/closed ones are shown with a disabled "Batch full" button.
function BatchCard({ batch, state }) {
    const [showDetails, setShowDetails] = useState(false);
    const topics = syllabusTopics(batch.syllabus);

    return (
        <div className={`card batch-card ${batch.admissionOpen ? "" : "batch-full"}`}>
            <div className="row" style={{ justifyContent: "space-between" }}>
                {batch.admissionOpen
                    ? <Badge tone="success">Admissions open</Badge>
                    : <Badge tone="danger">Batch full</Badge>}
                {batch.duration && <Badge tone="neutral">{batch.duration}</Badge>}
            </div>

            <h3>{batch.name}</h3>

            <div className="batch-fee">
                {formatCurrency(batch.fees)}<small>course fees</small>
            </div>

            <div className="batch-meta">
                <div><Icon name="user-check" size={16} /> {batch.facultyName || "Faculty to be announced"}</div>
                {batch.schedule && <div><Icon name="clock" size={16} /> {batch.schedule}</div>}
                {batch.startDate && <div><Icon name="calendar" size={16} /> Starts {formatDate(batch.startDate)}</div>}
                {topics.length > 0 && <div><Icon name="book-open" size={16} /> {topics.length} syllabus topics</div>}
            </div>

            <div className="batch-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDetails(true)}>
                    <Icon name="eye" size={16} /> View details
                </button>
                <ApplyAction batch={batch} state={state} />
            </div>

            {showDetails && (
                <BatchDetailsModal
                    batch={batch}
                    onClose={() => setShowDetails(false)}
                    action={<ApplyAction batch={batch} state={state} />}
                />
            )}
        </div>
    );
}

export default BatchCard;
