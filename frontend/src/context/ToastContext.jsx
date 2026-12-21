import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import Icon from "../components/ui/Icon";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(1);

    const dismiss = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const push = useCallback(
        (type, message, duration = 4500) => {
            const id = nextId.current++;

            setToasts((list) => [...list.slice(-3), { id, type, message }]);

            if (duration > 0) setTimeout(() => dismiss(id), duration);
        },
        [dismiss]
    );

    const api = useMemo(
        () => ({
            success: (m) => push("success", m),
            error: (m) => push("error", m, 7000),
            info: (m) => push("info", m)
        }),
        [push]
    );

    const iconFor = { success: "check-circle", error: "alert-circle", info: "info" };

    return (
        <ToastContext.Provider value={api}>
            {children}

            <div className="toast-region" aria-live="polite" aria-atomic="false">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast ${t.type}`} role={t.type === "error" ? "alert" : "status"}>
                        <span className="toast-icon"><Icon name={iconFor[t.type]} size={18} /></span>
                        <span className="toast-msg">{t.message}</span>
                        <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
                            <Icon name="x" size={16} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    return useContext(ToastContext);
}
