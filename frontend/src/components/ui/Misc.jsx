import { useState } from "react";
import Icon from "./Icon";
import { initials } from "../../utils/format";
import { useToast } from "../../context/ToastContext";

export function PageHeader({ title, subtitle, actions }) {
    return (
        <div className="page-header">
            <div>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="page-header-actions">{actions}</div>}
        </div>
    );
}

export function StatCard({ icon, tone = "primary", label, value, sub }) {
    return (
        <div className="card stat-card">
            <div className={`stat-icon tone-${tone}`}><Icon name={icon} size={22} /></div>
            <div style={{ minWidth: 0 }}>
                <div className="stat-label">{label}</div>
                <div className="stat-value">{value}</div>
                {sub && <div className="stat-sub">{sub}</div>}
            </div>
        </div>
    );
}

export function Badge({ tone = "neutral", children }) {
    return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Avatar({ name }) {
    return <span className="avatar" aria-hidden="true">{initials(name)}</span>;
}

export function SearchBox({ value, onChange, placeholder = "Search..." }) {
    return (
        <div className="search-box">
            <Icon name="search" size={17} />
            <input
                className="input"
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
            />
        </div>
    );
}

// A button that shows a spinner and disables itself while `loading`
export function LoadingButton({ loading, children, className = "btn btn-primary", ...rest }) {
    return (
        <button className={className} disabled={loading || rest.disabled} {...rest}>
            {loading && <span className="btn-spinner" />}
            {children}
        </button>
    );
}

// Shows an id with a copy-to-clipboard button
export function IdChip({ id }) {
    const toast = useToast();
    const [copied, setCopied] = useState(false);

    if (!id) return null;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(id);
            setCopied(true);
            toast.success("ID copied to clipboard");
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error("Could not copy. Select the ID and copy it manually.");
        }
    };

    return (
        <span className="id-chip">
            {id}
            <button type="button" onClick={copy} aria-label="Copy ID" title="Copy ID">
                <Icon name={copied ? "check-circle" : "copy"} size={14} />
            </button>
        </span>
    );
}

// Admission application status badge
const ADMISSION_STATUS = {
    PENDING: { tone: "warning", label: "Pending" },
    APPROVED: { tone: "success", label: "Approved" },
    REJECTED: { tone: "danger", label: "Rejected" },
    CANCELLED: { tone: "neutral", label: "Cancelled" }
};

export function AdmissionStatusBadge({ status }) {
    const s = ADMISSION_STATUS[status] || { tone: "neutral", label: status };
    return <Badge tone={s.tone}>{s.label}</Badge>;
}

// Paid / Partial / Unpaid badge from amounts
export function FeeStatusBadge({ paid, total }) {
    if (total > 0 && paid >= total) return <Badge tone="success">Paid</Badge>;
    if (paid > 0) return <Badge tone="warning">Partial</Badge>;
    return <Badge tone="danger">Unpaid</Badge>;
}
