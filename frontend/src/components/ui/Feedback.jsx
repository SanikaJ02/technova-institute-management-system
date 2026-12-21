import Icon from "./Icon";

export function PageLoader({ label = "Loading..." }) {
    return (
        <div className="page-loader" role="status" aria-live="polite">
            <span className="spinner" />
            <span>{label}</span>
        </div>
    );
}

export function EmptyState({ icon = "inbox", title, message, action }) {
    return (
        <div className="state-box">
            <div className="state-icon"><Icon name={icon} size={26} /></div>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {action}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        <div className="state-box error" role="alert">
            <div className="state-icon"><Icon name="alert-circle" size={26} /></div>
            <h3>Something went wrong</h3>
            <p>{message}</p>
            {onRetry && (
                <button type="button" className="btn btn-secondary" onClick={onRetry}>
                    <Icon name="refresh" size={16} /> Try again
                </button>
            )}
        </div>
    );
}

const ALERT_ICON = {
    error: "alert-circle",
    warning: "alert-circle",
    info: "info",
    success: "check-circle"
};

export function Alert({ type = "info", children, action }) {
    return (
        <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
            <Icon name={ALERT_ICON[type]} size={18} />
            <div className="alert-body">{children}</div>
            {action && <div className="alert-action">{action}</div>}
        </div>
    );
}
