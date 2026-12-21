// What a student can do for a batch, based on their existing applications.
//   enrolled -> an APPROVED application exists (one batch per student record)
//   active   -> a PENDING application for this batch
//   rejected -> an earlier application for this batch was rejected or cancelled
//              (cancelled = the institute later removed the enrolment)
export function applicationState(batchId, applications) {
    const enrolled = applications.find((a) => a.status === "APPROVED") || null;
    const active = applications.find((a) => a.batchId === batchId && a.status === "PENDING") || null;
    const rejected = applications.some((a) => a.batchId === batchId && (a.status === "REJECTED" || a.status === "CANCELLED"));

    return { enrolled, active, rejected };
}
