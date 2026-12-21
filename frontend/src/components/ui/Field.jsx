import { useId } from "react";
import Icon from "./Icon";

// Label + control + validation message. The control is passed as a render
// function so it receives the generated id and aria attributes.
export function Field({ label, error, hint, required, className = "", children }) {
    const id = useId();
    const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

    return (
        <div className={`field ${error ? "invalid" : ""} ${className}`}>
            <label htmlFor={id}>
                {label}
                {required && <span className="req" aria-hidden="true">*</span>}
            </label>

            {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}

            {error ? (
                <span className="error-text" id={`${id}-err`}>
                    <Icon name="alert-circle" size={14} /> {error}
                </span>
            ) : (
                hint && <span className="hint" id={`${id}-hint`}>{hint}</span>
            )}
        </div>
    );
}

export function TextField({ label, error, hint, required, className, value, onChange, ...rest }) {
    return (
        <Field label={label} error={error} hint={hint} required={required} className={className}>
            {(aria) => <input className="input" value={value} onChange={onChange} {...aria} {...rest} />}
        </Field>
    );
}

export function SelectField({ label, error, hint, required, className, value, onChange, children, ...rest }) {
    return (
        <Field label={label} error={error} hint={hint} required={required} className={className}>
            {(aria) => (
                <select className="select" value={value} onChange={onChange} {...aria} {...rest}>
                    {children}
                </select>
            )}
        </Field>
    );
}
