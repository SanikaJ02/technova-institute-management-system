// Currency is not defined by the backend (fees/amount are plain integers).
// Change CURRENCY here if the institute uses something other than rupees.
const CURRENCY = { code: "INR", locale: "en-IN" };

export function formatCurrency(amount) {
    return new Intl.NumberFormat(CURRENCY.locale, {
        style: "currency",
        currency: CURRENCY.code,
        maximumFractionDigits: 0
    }).format(Number(amount) || 0);
}

// Jackson may send LocalDate as "2026-01-05" (default) or as [2026,1,5]
export function toDateString(value) {
    if (!value) return "";
    if (Array.isArray(value)) {
        const [y, m, d] = value;
        return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
    return String(value).slice(0, 10);
}

// Parse "YYYY-MM-DD" as a LOCAL date (new Date("2026-01-05") would be UTC and
// can show the previous day in some time zones)
export function parseLocalDate(isoDate) {
    const [y, m, d] = toDateString(isoDate).split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

export function formatDate(value) {
    const date = value instanceof Date ? value : parseLocalDate(value);
    if (!date || Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

export function todayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
    ).padStart(2, "0")}`;
}

export function timeAgo(date) {
    if (!date) return "";

    const seconds = Math.round((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) return "just now";

    const units = [
        ["year", 31536000],
        ["month", 2592000],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60]
    ];

    for (const [name, size] of units) {
        if (seconds >= size) {
            const n = Math.floor(seconds / size);
            return `${n} ${name}${n > 1 ? "s" : ""} ago`;
        }
    }

    return "just now";
}

export function initials(name) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export const PAYMENT_MODES = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" }
];

export const paymentModeLabel = (mode) =>
    PAYMENT_MODES.find((m) => m.value === mode)?.label || mode || "—";

// Syllabus is stored as plain text, one topic per line
export function syllabusTopics(text) {
    return String(text || "")
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, "").trim())
        .filter(Boolean);
}
