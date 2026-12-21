import { useEffect, useRef } from "react";
import Icon from "./Icon";

// Accessible modal dialog: Esc to close, click outside to close, focus moves
// into the dialog, page scroll is locked while open.
export function Modal({ title, subtitle, onClose, children, footer, size = "", busy = false }) {
    const dialogRef = useRef(null);
    const closeRef = useRef(onClose);

    useEffect(() => {
        closeRef.current = onClose;
    });

    useEffect(() => {
        const previouslyFocused = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        // Focus first field, otherwise the dialog itself
        const firstField = dialogRef.current?.querySelector(
            "input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
        );
        (firstField || dialogRef.current)?.focus();

        const onKey = (e) => {
            if (e.key === "Escape" && !busy) closeRef.current?.();
        };

        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, [busy]);

    return (
        <div
            className="modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !busy) onClose();
            }}
        >
            <div
                ref={dialogRef}
                className={`modal ${size}`}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                tabIndex={-1}
            >
                <div className="modal-head">
                    <div>
                        <h2>{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>

                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close dialog"
                    >
                        <Icon name="x" />
                    </button>
                </div>

                <div className="modal-body">{children}</div>

                {footer && <div className="modal-foot">{footer}</div>}
            </div>
        </div>
    );
}

export function ConfirmDialog({
    title,
    message,
    confirmLabel = "Confirm",
    danger = false,
    busy = false,
    onConfirm,
    onCancel
}) {
    return (
        <Modal
            title={title}
            size="narrow"
            onClose={onCancel}
            busy={busy}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy && <span className="btn-spinner" />}
                        {confirmLabel}
                    </button>
                </>
            }
        >
            <p className="muted">{message}</p>
        </Modal>
    );
}
