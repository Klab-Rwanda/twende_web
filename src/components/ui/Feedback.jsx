import { useEffect, useRef } from "react";
import {
    ArrowsClockwiseIcon,
    CheckCircleIcon,
    InfoIcon,
    SpinnerGapIcon,
    WarningCircleIcon,
    WarningIcon,
} from "@phosphor-icons/react";
import { apiError } from "../../lib/http.js";
import { Button } from "./Button.jsx";

export function Spinner({ label = "Loading", className = "" }) {
    return (
        <div role="status" className={`flex items-center justify-center gap-2 py-10 text-muted ${className}`}>
            <SpinnerGapIcon className="size-5 animate-spin" aria-hidden />
            <span className="text-sm">{label}…</span>
        </div>
    );
}

export function Skeleton({ className = "" }) {
    return <div className={`animate-pulse rounded-2xl bg-sunken ${className}`} />;
}

export function EmptyState({ icon: Icon, title, description, action, className = "" }) {
    return (
        <div className={`flex flex-col items-center justify-center px-4 py-12 text-center ${className}`}>
            {Icon && (
                <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-sunken text-muted">
                    <Icon className="size-5" weight="duotone" aria-hidden />
                </span>
            )}
            <p className="text-sm font-medium text-ink">{title}</p>
            {description && <p className="mt-1 max-w-md text-[13px] text-muted">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}


export function ErrorState({ error, onRetry, title = "Couldn't load this", className = "" }) {
    const ref = useRef(null);
    const msg = apiError(error);
    useEffect(() => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, [msg]);
    return (
        <div ref={ref} className={`flex flex-col items-center px-4 py-10 text-center ${className}`} role="alert">
            <span className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
                <WarningCircleIcon className="size-6" aria-hidden />
            </span>
            <p className="t-h4">{title}</p>
            <p className="mt-1 max-w-md text-sm text-muted">{msg}</p>
            {onRetry && (
                <Button className="mt-4" size="sm" icon={ArrowsClockwiseIcon} onClick={() => onRetry()}>
                    Try again
                </Button>
            )}
        </div>
    );
}

const NOTICE = {
    info: ["bg-info-bg text-info", InfoIcon],
    warning: ["bg-warning-bg text-warning", WarningIcon],
    danger: ["bg-danger-bg text-danger", WarningCircleIcon],
    success: ["bg-success-bg text-success", CheckCircleIcon],
};

export function Notice({ tone = "info", title, children, className = "", scrollOnError = tone === "danger" }) {
    const [cls, Icon] = NOTICE[tone];
    const ref = useRef(null);
    const key = typeof children === "string" ? children : title || "";
    useEffect(() => {
        if (scrollOnError) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, [scrollOnError, key]);
    return (
        <div ref={ref} className={`flex gap-3 rounded-xl px-4 py-3 ${cls} ${className}`} role={tone === "danger" ? "alert" : "status"}>
            <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="text-sm">
                {title && <p className="font-semibold">{title}</p>}
                {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
            </div>
        </div>
    );
}


export function QueryState({ query, empty, isEmpty, children, loadingLabel }) {
    if (query.isLoading) return <Spinner label={loadingLabel} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;
    const data = query.data;
    const none = isEmpty ? isEmpty(data) : Array.isArray(data) && data.length === 0;
    if (none && empty) return empty;
    return children(data);
}
