import { useState } from "react";
import Icon from "../ui/Icon";
import { AdmissionStatusBadge } from "../ui/Misc";
import BatchDetailsModal from "./BatchDetailsModal";
import { formatCurrency, formatDate } from "../../utils/format";

// One admission application with a simple progress tracker.
// The batch schedule is shown even while the application is still pending.
function ApplicationCard({ application }) {
    const [showDetails, setShowDetails] = useState(false);
    const { status } = application;

    const decisionClass = status === "APPROVED" ? "ok" : status === "REJECTED" || status === "CANCELLED" ? "bad" : "";
    const decisionLabel =
        status === "APPROVED" ? "Approved"
            : status === "REJECTED" ? "Rejected"
                : status === "CANCELLED" ? "Cancelled"
                    : "Decision pending";

    const hasDetails = Boolean(
        application.batchSchedule || application.batchStartDate || application.batchDuration || application.batchSyllabus
    );

    return (
        <div className={`card app-card ${status === "APPROVED" ? "admitted-card" : ""}`}>
            <div className="app-card-head">
                <div>
                    <h3>{application.batchName || "Batch no longer available"}</h3>
                    <div className="cell-sub">
                        Submitted {application.submittedAt ? formatDate(application.submittedAt) : "—"}
                    </div>
                </div>
                <AdmissionStatusBadge status={status} />
            </div>

            <div className="steps" aria-label={`Application status: ${decisionLabel}`}>
                <div className="step done"><span className="bar" />Submitted</div>
                <div className="step done"><span className="bar" />Under review</div>
                <div className={`step ${decisionClass}`}><span className="bar" />{decisionLabel}</div>
            </div>

            <dl className="kv" style={{ gridTemplateColumns: "110px minmax(0, 1fr)" }}>
                <dt>Course fees</dt><dd>{formatCurrency(application.batchFees)}</dd>
                <dt>Faculty</dt><dd>{application.facultyName || "To be announced"}</dd>
                <dt>Schedule</dt><dd>{application.batchSchedule || "To be announced"}</dd>
                {application.batchStartDate && <><dt>Starts on</dt><dd>{formatDate(application.batchStartDate)}</dd></>}
                {application.batchDuration && <><dt>Duration</dt><dd>{application.batchDuration}</dd></>}
                {application.reviewedAt && (
                    <>
                        <dt>{status === "APPROVED" ? "Approved on" : "Reviewed on"}</dt>
                        <dd>{formatDate(application.reviewedAt)}</dd>
                    </>
                )}
                {application.remarks && (<><dt>Remarks</dt><dd>{application.remarks}</dd></>)}
            </dl>

            {hasDetails && (
                <div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDetails(true)}>
                        <Icon name="book-open" size={15} /> View syllabus &amp; details
                    </button>
                </div>
            )}

            {status === "APPROVED" && (
                <div className="alert alert-success" role="status">
                    <Icon name="check-circle" size={18} />
                    <div className="alert-body">
                        Congratulations! You are now an officially registered student of this batch.
                        Online fee payment will be available here soon; until then, please pay fees at
                        the institute office.
                    </div>
                </div>
            )}

            {status === "CANCELLED" && (
                <div className="alert alert-warning" role="status">
                    <Icon name="alert-circle" size={18} />
                    <div className="alert-body">
                        Your enrolment in this batch was removed by the institute. You can still sign in
                        and apply again if admissions are open.
                    </div>
                </div>
            )}

            {status === "REJECTED" && (
                <div className="alert alert-error" role="status">
                    <Icon name="x-circle" size={18} />
                    <div className="alert-body">
                        Your application was not approved. You may apply again if admissions are still open.
                    </div>
                </div>
            )}

            {showDetails && (
                <BatchDetailsModal
                    hideStatus
                    onClose={() => setShowDetails(false)}
                    batch={{
                        name: application.batchName,
                        fees: application.batchFees,
                        facultyName: application.facultyName,
                        schedule: application.batchSchedule,
                        startDate: application.batchStartDate,
                        duration: application.batchDuration,
                        syllabus: application.batchSyllabus
                    }}
                />
            )}
        </div>
    );
}

export default ApplicationCard;
