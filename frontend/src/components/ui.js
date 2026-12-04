// Small shared building blocks: feedback, loading and empty states, stars, form fields.
import { useCallback, useEffect, useState } from "react";
import { errorText } from "../api";

// Inline message next to the thing it is about (replaces alert() and toasts).
// type: success | error | info | warn
export const Notice = ({ type = 'info', children }) => {
    if (!children) return null;
    return <div className={'notice notice-' + type} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
};

export const Loading = ({ label = 'Loading…' }) => (
    <div className="loading" role="status"><span className="spinner" aria-hidden="true"></span>{label}</div>
);

export const Empty = ({ title, children }) => (
    <div className="empty">
        <h3>{title}</h3>
        <div>{children}</div>
    </div>
);

export const PageHeader = ({ title, subtitle, children }) => (
    <div className="page-header">
        <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
        </div>
        {children && <div className="row">{children}</div>}
    </div>
);

// Read-only rating. value 0..5, or empty for "not rated yet".
export const Stars = ({ value, count }) => {
    const v = Number(value);
    if (!value || !Number.isFinite(v)) {
        return <span className="stars">No ratings yet</span>;
    }
    return (
        <span className="stars" title={v + ' out of 5'}>
            <span className="stars-icons" aria-hidden="true">
                ★★★★★
                <span className="stars-fill" style={{ width: (Math.min(v, 5) / 5) * 100 + '%' }}>★★★★★</span>
            </span>
            <span>{v.toFixed(1)}{count ? ' (' + count + ')' : ''}</span>
        </span>
    );
};

export const StarInput = ({ value, onChange, label }) => (
    <div className="star-input" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} className={n <= value ? 'on' : ''} role="radio" aria-checked={n === value}
                aria-label={n + (n === 1 ? ' star' : ' stars')} onClick={() => onChange(n)}>★</button>
        ))}
    </div>
);

// Label, control, hint and validation message in one block.
export const Field = ({ label, id, error, hint, children }) => (
    <div className="field">
        <label htmlFor={id}>{label}</label>
        {children}
        {hint && !error && <span className="hint">{hint}</span>}
        {error && <span className="error" role="alert">{error}</span>}
    </div>
);

const STATUS_CLASS = { Resolved: 'badge-ok', Pending: 'badge-warn', unresolved: 'badge-danger' };
const STATUS_TEXT = { Resolved: 'Resolved', Pending: 'Pending', unresolved: 'Unresolved' };
export const StatusBadge = ({ status }) => (
    <span className={'badge ' + (STATUS_CLASS[status] || 'badge-info')}>{STATUS_TEXT[status] || status}</span>
);

// Runs an async loader on mount and when deps change.
// Returns { data, loading, error, reload }.
export const useLoad = (loader, deps = []) => {
    const [state, setState] = useState({ data: null, loading: true, error: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const run = useCallback(loader, deps);
    const reload = useCallback(() => {
        let cancelled = false;
        setState((s) => ({ ...s, loading: true, error: '' }));
        run()
            .then((data) => { if (!cancelled) setState({ data, loading: false, error: '' }); })
            .catch((e) => { if (!cancelled) setState({ data: null, loading: false, error: errorText(e, 'This could not be loaded.') }); });
        return () => { cancelled = true; };
    }, [run]);
    useEffect(() => reload(), [reload]);
    return { ...state, reload };
};

export const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(text || '').trim());
export const MIN_PASSWORD_LENGTH = 8;
