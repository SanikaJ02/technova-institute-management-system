// One place for every backend call. Only endpoints that exist in the Spring
// Boot controllers are used here:
//
//   AuthController        POST /auth/login, POST /auth/register
//   AdmissionController   GET /admissions/batches, POST /admissions, GET /admissions/my (STUDENT)
//                         GET /admissions, PUT /admissions/{id}/approve|reject (ADMIN)
//   StudentController     POST/GET /student, GET /student/batch/{batchId}, DELETE /student/{id}
//   FacultyController     POST/GET /faculty, GET/PUT/DELETE /faculty/{id},
//                         GET /faculty/logins, POST/PUT /faculty/{id}/login (ADMIN)
//   FacultyPortalController  GET /faculty-portal/batches, .../batches/{id}/students,
//                         .../batches/{id}/attendance, POST /faculty-portal/attendance (FACULTY)
//   StudentPortalController  GET /student-portal/summary (STUDENT)
//   BatchEntryController  GET/POST /batches, GET/PUT/DELETE /batches/id/{id},
//                         PUT /batches/assignFaculty/{batchId}/{facultyId}
//   AttendanceController  POST /attendance, GET /attendance/batch/{batchId},
//                         GET /attendance/batch/{batchId}/date/{date}
//   PaymentController     POST/GET /payment, GET /payment/student/{id},
//                         GET /payment/batch/{id},
//                         GET /payment/student/{s}/batch/{b}/paid | /remaining

import api from "./api";
import { toId } from "../utils/ids";
import { toDateString } from "../utils/format";

const enc = encodeURIComponent;

/* ---------- Response normalizers (ObjectId -> string, dates -> ISO) ---------- */

export const normStudent = (s) => ({
    id: toId(s.id),
    name: s.name ?? "",
    email: s.email ?? "",
    phone: s.phone ?? "",
    batchId: toId(s.batchId)
});

export const normFaculty = (f) => ({
    id: toId(f.id),
    name: f.name ?? "",
    email: f.email ?? "",
    phone: f.phone ?? "",
    qualification: f.qualification ?? "",
    specialization: f.specialization ?? "",
    experience: Number(f.experience) || 0
});

export const normBatch = (b) => ({
    id: toId(b.id),
    name: b.name ?? "",
    fees: Number(b.fees) || 0,
    facultyId: toId(b.facultyId),
    // Batches created before admissions existed have no flag -> closed
    admissionOpen: b.admissionOpen === true,
    // Optional details (older batches may not have them)
    schedule: b.schedule ?? "",
    startDate: toDateString(b.startDate),
    duration: b.duration ?? "",
    syllabus: b.syllabus ?? ""
});

// Batch as shown to students (GET /admissions/batches).
// admissionOpen === false means the batch is full / closed.
export const normOpenBatch = (b) => ({
    id: toId(b.id),
    name: b.name ?? "",
    fees: Number(b.fees) || 0,
    facultyName: b.facultyName ?? "",
    admissionOpen: b.admissionOpen === true,
    schedule: b.schedule ?? "",
    startDate: toDateString(b.startDate),
    duration: b.duration ?? "",
    syllabus: b.syllabus ?? ""
});

export const normAdmission = (a) => ({
    id: toId(a.id),
    batchId: toId(a.batchId),
    batchName: a.batchName ?? "",
    batchFees: Number(a.batchFees) || 0,
    facultyName: a.facultyName ?? "",
    batchSchedule: a.batchSchedule ?? "",
    batchStartDate: toDateString(a.batchStartDate),
    batchDuration: a.batchDuration ?? "",
    batchSyllabus: a.batchSyllabus ?? "",
    studentId: toId(a.studentId),
    fullName: a.fullName ?? "",
    email: a.email ?? "",
    mobile: a.mobile ?? "",
    dateOfBirth: toDateString(a.dateOfBirth),
    address: a.address ?? "",
    qualification: a.qualification ?? "",
    status: a.status ?? "PENDING",
    submittedAt: a.submittedAt ? new Date(a.submittedAt) : null,
    reviewedAt: a.reviewedAt ? new Date(a.reviewedAt) : null,
    remarks: a.remarks ?? ""
});

export const normPayment = (p) => ({
    id: toId(p.id),
    studentId: toId(p.studentId),
    batchId: toId(p.batchId),
    amount: Number(p.amount) || 0,
    paymentDate: toDateString(p.paymentDate),
    paymentMode: p.paymentMode ?? "",
    transactionId: p.transactionId ?? ""
});

export const normAttendance = (a) => ({
    id: toId(a.id),
    batchId: toId(a.batchId),
    facultyId: toId(a.facultyId),
    date: toDateString(a.date),
    records: (a.records || []).map((r) => ({
        studentId: toId(r.studentId),
        status: r.status
    }))
});

const list = (normalizer) => (res) => (Array.isArray(res.data) ? res.data.map(normalizer) : []);

/* ---------- Auth ---------- */

export const authApi = {
    login: (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data),

    // Creates a STUDENT login account only (no student/academic record)
    registerStudent: ({ name, email, password }) =>
        api
            .post("/auth/register", { name, email, password, role: "STUDENT" })
            .then((r) => r.data)
};

/* ---------- Students (ADMIN) ---------- */

export const studentApi = {
    list: () => api.get("/student").then(list(normStudent)),
    byBatch: (batchId) => api.get(`/student/batch/${enc(batchId)}`).then(list(normStudent)),
    remove: (id) => api.delete(`/student/${enc(id)}`)
    // NOTE: the backend has no update (PUT) or get-by-id endpoint for students
};

/* ---------- Faculty (ADMIN) ---------- */

export const facultyApi = {
    list: () => api.get("/faculty").then(list(normFaculty)),
    create: (data) => api.post("/faculty", data).then((r) => normFaculty(r.data)),
    update: (id, data) => api.put(`/faculty/${enc(id)}`, data).then((r) => normFaculty(r.data)),
    remove: (id) => api.delete(`/faculty/${enc(id)}`),

    // Faculty accounts are never self-registered: the admin creates the login
    // (role FACULTY, email = faculty email) with a temporary password.
    loginIds: () => api.get("/faculty/logins").then((r) => (Array.isArray(r.data) ? r.data : [])),
    createLogin: (id, password) => api.post(`/faculty/${enc(id)}/login`, { password }),
    resetLogin: (id, password) => api.put(`/faculty/${enc(id)}/login`, { password })
};

/* ---------- Batches (ADMIN) ---------- */

export const batchApi = {
    list: () => api.get("/batches").then(list(normBatch)),
    create: (data) => api.post("/batches", data).then((r) => normBatch(r.data)),

    // Updates name, fees, schedule, start date, duration and syllabus
    update: (id, data) => api.put(`/batches/id/${enc(id)}`, data).then((r) => normBatch(r.data)),
    remove: (id) => api.delete(`/batches/id/${enc(id)}`),
    assignFaculty: (batchId, facultyId) =>
        api.put(`/batches/assignFaculty/${enc(batchId)}/${enc(facultyId)}`).then((r) => r.data),

    // Open or close admissions for a batch
    setAdmission: (id, open) =>
        api.put(`/batches/id/${enc(id)}/admission`, { open }).then((r) => normBatch(r.data))
};

/* ---------- Attendance (ADMIN, FACULTY) ---------- */

export const attendanceApi = {
    mark: (data) => api.post("/attendance", data).then((r) => normAttendance(r.data)),

    // ADMIN: correct the Present/Absent marks of a saved session
    update: (id, records) => api.put(`/attendance/${enc(id)}`, { records }).then((r) => normAttendance(r.data)),
    byBatch: (batchId) => api.get(`/attendance/batch/${enc(batchId)}`).then(list(normAttendance)),

    // The backend answers 200 with an empty body when nothing is recorded
    byBatchAndDate: (batchId, date) =>
        api.get(`/attendance/batch/${enc(batchId)}/date/${enc(date)}`).then((r) =>
            r.data && typeof r.data === "object" ? normAttendance(r.data) : null
        )
};

/* ---------- Payments (ADMIN) ---------- */

export const paymentApi = {
    list: () => api.get("/payment").then(list(normPayment)),
    byStudent: (studentId) => api.get(`/payment/student/${enc(studentId)}`).then(list(normPayment)),
    byBatch: (batchId) => api.get(`/payment/batch/${enc(batchId)}`).then(list(normPayment)),
    create: (data) => api.post("/payment", data).then((r) => normPayment(r.data)),
    // ADMIN: remove a wrongly recorded payment
    remove: (id) => api.delete(`/payment/${enc(id)}`),
    totalPaid: (studentId, batchId) =>
        api.get(`/payment/student/${enc(studentId)}/batch/${enc(batchId)}/paid`).then((r) => Number(r.data) || 0),
    remaining: (studentId, batchId) =>
        api.get(`/payment/student/${enc(studentId)}/batch/${enc(batchId)}/remaining`).then((r) => Number(r.data) || 0)
};

/* ---------- Admissions ---------- */

export const admissionApi = {
    // STUDENT
    openBatches: () =>
        api.get("/admissions/batches").then((r) => (Array.isArray(r.data) ? r.data.map(normOpenBatch) : [])),
    mine: () => api.get("/admissions/my").then(list(normAdmission)),
    apply: (data) => api.post("/admissions", data).then((r) => normAdmission(r.data)),

    // ADMIN
    list: () => api.get("/admissions").then(list(normAdmission)),
    approve: (id, remarks) => api.put(`/admissions/${enc(id)}/approve`, { remarks }).then((r) => normAdmission(r.data)),
    reject: (id, remarks) => api.put(`/admissions/${enc(id)}/reject`, { remarks }).then((r) => normAdmission(r.data))
};

/* ---------- Faculty portal (FACULTY: always the logged-in faculty's own data) ---------- */

const normFacultyBatch = (b) => ({
    id: toId(b.id),
    name: b.name ?? "",
    fees: Number(b.fees) || 0,
    studentCount: Number(b.studentCount) || 0,
    schedule: b.schedule ?? "",
    startDate: toDateString(b.startDate),
    duration: b.duration ?? "",
    syllabus: b.syllabus ?? ""
});

export const facultyPortalApi = {
    batches: () => api.get("/faculty-portal/batches").then(list(normFacultyBatch)),
    students: (batchId) => api.get(`/faculty-portal/batches/${enc(batchId)}/students`).then(list(normStudent)),
    attendance: (batchId) => api.get(`/faculty-portal/batches/${enc(batchId)}/attendance`).then(list(normAttendance)),

    // No facultyId: the server uses the logged-in faculty member
    mark: ({ batchId, date, records }) =>
        api.post("/faculty-portal/attendance", { batchId, date, records }).then((r) => normAttendance(r.data))
};

/* ---------- Student portal (STUDENT: always the logged-in student's own data) ---------- */

const normSummary = (d) => ({
    enrolled: d.enrolled === true,
    batchId: toId(d.batchId),
    batchName: d.batchName ?? "",
    facultyName: d.facultyName ?? "",
    schedule: d.schedule ?? "",
    startDate: toDateString(d.startDate),
    duration: d.duration ?? "",
    syllabus: d.syllabus ?? "",
    totalFees: Number(d.totalFees) || 0,
    feesPaid: Number(d.feesPaid) || 0,
    feesRemaining: Number(d.feesRemaining) || 0,
    payments: (d.payments || []).map((p) => ({
        paymentDate: toDateString(p.paymentDate),
        amount: Number(p.amount) || 0,
        paymentMode: p.paymentMode ?? ""
    })),
    sessionsTotal: Number(d.sessionsTotal) || 0,
    sessionsPresent: Number(d.sessionsPresent) || 0,
    sessionsAbsent: Number(d.sessionsAbsent) || 0,
    // null = nothing recorded yet
    attendancePercent: typeof d.attendancePercent === "number" && d.attendancePercent >= 0 ? d.attendancePercent : null
});

export const studentPortalApi = {
    summary: () => api.get("/student-portal/summary").then((r) => normSummary(r.data || {}))
};
