// Client-side validation mirrors the rules enforced by the backend services so
// users get instant feedback. The backend still validates everything.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9\s-]{6,17}$/;

export const isBlank = (v) => v === undefined || v === null || String(v).trim() === "";

export const validEmail = (v) => EMAIL.test(String(v).trim());
export const validPhone = (v) => PHONE.test(String(v).trim());

export function validateStudent(form) {
    const e = {};
    if (isBlank(form.name)) e.name = "Name is required";
    if (isBlank(form.email)) e.email = "Email is required";
    else if (!validEmail(form.email)) e.email = "Enter a valid email address";
    if (isBlank(form.phone)) e.phone = "Phone is required";
    else if (!validPhone(form.phone)) e.phone = "Enter a valid phone number";
    if (isBlank(form.batchId)) e.batchId = "Select a batch";
    return e;
}

export function validateFaculty(form) {
    const e = {};
    if (isBlank(form.name)) e.name = "Name is required";
    if (isBlank(form.email)) e.email = "Email is required";
    else if (!validEmail(form.email)) e.email = "Enter a valid email address";
    if (isBlank(form.phone)) e.phone = "Phone is required";
    else if (!validPhone(form.phone)) e.phone = "Enter a valid phone number";
    if (isBlank(form.qualification)) e.qualification = "Qualification is required";
    if (isBlank(form.specialization)) e.specialization = "Specialization is required";

    if (isBlank(form.experience)) e.experience = "Experience is required";
    else if (!/^\d+$/.test(String(form.experience).trim()))
        e.experience = "Enter whole years (0 or more)";
    return e;
}

export function validateBatch(form) {
    const e = {};
    if (isBlank(form.name)) e.name = "Batch name is required";

    if (isBlank(form.fees)) e.fees = "Fees are required";
    else if (!/^\d+$/.test(String(form.fees).trim()) || Number(form.fees) <= 0)
        e.fees = "Fees must be a whole number greater than 0";

    if (String(form.schedule || "").trim().length > 100) e.schedule = "Schedule must not exceed 100 characters";
    if (String(form.duration || "").trim().length > 50) e.duration = "Duration must not exceed 50 characters";
    if (String(form.syllabus || "").trim().length > 4000) e.syllabus = "Syllabus must not exceed 4000 characters";
    return e;
}

export function validateTempPassword(password) {
    if (!password) return "Password is required";
    if (password.length < 8) return "Password must contain at least 8 characters";
    if (new TextEncoder().encode(password).length > 72) return "Password must not exceed 72 bytes";
    return "";
}

export function validatePayment(form, remaining) {
    const e = {};
    if (isBlank(form.studentId)) e.studentId = "Select a student";

    if (isBlank(form.amount)) e.amount = "Amount is required";
    else if (!/^\d+$/.test(String(form.amount).trim()) || Number(form.amount) <= 0)
        e.amount = "Amount must be a whole number greater than 0";
    else if (remaining !== null && remaining !== undefined && Number(form.amount) > remaining)
        e.amount = `Amount exceeds the remaining fees (${remaining})`;

    if (isBlank(form.paymentDate)) e.paymentDate = "Payment date is required";
    if (isBlank(form.paymentMode)) e.paymentMode = "Select a payment mode";
    else if (form.paymentMode !== "CASH" && isBlank(form.transactionId))
        e.transactionId = "Transaction ID is required for UPI / bank transfer";
    return e;
}

export function validateRegistration(form) {
    const e = {};
    if (isBlank(form.name)) e.name = "Name is required";
    if (isBlank(form.email)) e.email = "Email is required";
    else if (!validEmail(form.email)) e.email = "Enter a valid email address";

    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 8) e.password = "Password must contain at least 8 characters";
    else if (new TextEncoder().encode(form.password).length > 72)
        e.password = "Password must not exceed 72 bytes";

    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    return e;
}

export function validateApplication(form) {
    const e = {};
    if (isBlank(form.batchId)) e.batchId = "Select a batch";
    if (isBlank(form.fullName)) e.fullName = "Full name is required";
    else if (form.fullName.trim().length > 100) e.fullName = "Name must not exceed 100 characters";

    if (isBlank(form.mobile)) e.mobile = "Mobile number is required";
    else if (!validPhone(form.mobile)) e.mobile = "Enter a valid mobile number";

    if (isBlank(form.dateOfBirth)) e.dateOfBirth = "Date of birth is required";
    else {
        const dob = new Date(form.dateOfBirth);
        if (Number.isNaN(dob.getTime()) || dob >= new Date() || dob < new Date("1900-01-01"))
            e.dateOfBirth = "Enter a valid date of birth";
    }

    if (isBlank(form.address)) e.address = "Address is required";
    else if (form.address.trim().length > 500) e.address = "Address must not exceed 500 characters";

    if (isBlank(form.qualification)) e.qualification = "Educational qualification is required";
    else if (form.qualification.trim().length > 100) e.qualification = "Qualification must not exceed 100 characters";
    return e;
}
