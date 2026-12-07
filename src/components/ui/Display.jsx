import { useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { label as humanize, money } from "../../lib/format.js";
import { STATUS_TONES, VEHICLE_STATUS_META } from "../../lib/status.js";
import { useAuth } from "../../context/AuthContext.jsx";

export function Card({ children, className = "", padded = true, as: Tag = "div", tone, ...rest }) {

    const skin = tone === "navy" ? "surface-navy shadow-md" : "border border-line/70 bg-surface shadow-sm";
    return (
        <Tag className={`rounded-2xl ${skin} ${padded ? "p-5 md:p-6" : ""} ${className}`} {...rest}>
            {children}
        </Tag>
    );
}

export function CardHeader({ title, description, actions, className = "" }) {
    return (
        <div className={`mb-5 flex flex-wrap items-start justify-between gap-3 ${className}`}>
            <div className="min-w-0">
                <h2 className="t-h3">{title}</h2>
                {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

const TONES = {
    neutral: "bg-sunken text-muted",
    navy: "bg-ink text-ink-inverse",
    amber: "bg-amber-tint text-amber-text",
    green: "bg-green-tint text-green",
    blue: "bg-blue-tint text-blue",
    violet: "bg-violet-tint text-violet",
    success: "bg-success-bg text-success",
    warning: "bg-warning-bg text-warning",
    danger: "bg-danger-bg text-danger",
    info: "bg-info-bg text-info",
};

export function Badge({ tone = "neutral", icon: Icon, children, className = "" }) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]} ${className}`}
        >
            {Icon && <Icon className="size-3" aria-hidden />}
            {children}
        </span>
    );
}


export function StatusBadge({ kind, value }) {
    if (!value) return <span className="text-muted">—</span>;
    if (kind === "vehicle") {
        const meta = VEHICLE_STATUS_META[value];
        return (
            <Badge tone={meta?.tone ?? "neutral"} icon={meta?.icon}>
                {meta?.label ?? humanize(value)}
            </Badge>
        );
    }
    return <Badge tone={STATUS_TONES[kind]?.[value] ?? "neutral"}>{humanize(value)}</Badge>;
}


export function Money({ value, currency, className = "", strong = false }) {
    const { currency: tenantCurrency } = useAuth();
    return (
        <span className={`tabular whitespace-nowrap ${strong ? "font-semibold" : ""} ${className}`}>
            {money(value, currency || tenantCurrency)}
        </span>
    );
}


export function Plate({ children, className = "" }) {
    return (
        <span
            className={`t-plate inline-flex items-center rounded-md border border-line bg-sunken px-1.5 py-px text-ink ${className}`}
        >
            {children}
        </span>
    );
}

export function Mono({ children, className = "" }) {
    return <span className={`t-plate text-ink ${className}`}>{children}</span>;
}

const KPI_TONES = {
    green: ["text-green", "bg-green-tint text-green"],
    blue: ["text-blue", "bg-blue-tint text-blue"],
    violet: ["text-violet", "bg-violet-tint text-violet"],
    danger: ["text-danger", "bg-danger-bg text-danger"],
    amber: ["text-amber-text", "bg-amber-tint text-amber-text"],
};

export function Kpi({ label, value, hint, tone, icon: Icon, to, featured = false }) {
    const [accent, chip] = featured
        ? ["text-ink", "bg-amber text-on-amber"]
        : (KPI_TONES[tone] ?? ["text-ink", "bg-sunken text-muted"]);
    const body = (
        <>
            <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] text-muted">{label}</p>
                {Icon && (
                    <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full ${chip}`}>
                        <Icon className="size-4" weight="duotone" aria-hidden />
                    </span>
                )}
            </div>
            <p className={`mt-3 break-words text-xl font-semibold tracking-tight tabular sm:text-[26px] sm:leading-8 ${accent}`}>{value}</p>
            {hint && <p className="mt-1 text-[13px] text-muted">{hint}</p>}
        </>
    );
    const cls = `block rounded-2xl p-5 ${featured ? "surface-navy shadow-md" : "border border-line/70 bg-surface shadow-sm"}`;
    return to ? (
        <NavLink to={to} className={`${cls} transition hover:-translate-y-px hover:shadow-md`}>
            {body}
        </NavLink>
    ) : (
        <div className={cls}>{body}</div>
    );
}

export function PageHeader({ overline, title, description, actions, backTo, backLabel, children }) {
    useEffect(() => {
        document.title = title ? `${title} · Twende` : "Twende · Rental management";
    }, [title]);

    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                {backTo && (
                    <Link to={backTo} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                        <ArrowLeftIcon className="size-4" aria-hidden /> {backLabel || "Back"}
                    </Link>
                )}
                {overline && <p className="mb-1 text-[13px] text-muted">{overline}</p>}
                <h1 className="t-h1">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-[13px] text-muted">{description}</p>}
                {children}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}


export function DescriptionList({ items, cols = 2 }) {
    const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols];
    return (
        <dl className={`grid grid-cols-1 gap-x-6 gap-y-4 ${grid}`}>
            {items
                .filter(Boolean)
                .map(([term, value]) => (
                    <div key={term} className="min-w-0">
                        <dt className="text-[13px] text-muted">{term}</dt>
                        <dd className="mt-1 break-words text-sm font-medium text-ink">
                            {value === null || value === undefined || value === "" ? "—" : value}
                        </dd>
                    </div>
                ))}
        </dl>
    );
}

export function Tabs({ tabs, value, onChange, className = "" }) {
    const keys = tabs.map((tab) => (Array.isArray(tab) ? tab[0] : tab));
    const onTabKeyDown = (e, idx) => {
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % keys.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + keys.length) % keys.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = keys.length - 1;
        if (nextIdx >= 0) {
            e.preventDefault();
            onChange(keys[nextIdx]);
            const btns = e.currentTarget.parentElement?.querySelectorAll('[role="tab"]');
            btns?.[nextIdx]?.focus();
        }
    };
    return (
        <div role="tablist" className={`flex gap-5 overflow-x-auto border-b border-line scroll-thin ${className}`}>
            {tabs.map((tab, idx) => {
                const [key, text, count] = Array.isArray(tab) ? tab : [tab, humanize(tab)];
                const active = key === value;
                return (
                    <button
                        key={key}
                        role="tab"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        type="button"
                        onClick={() => onChange(key)}
                        onKeyDown={(e) => onTabKeyDown(e, idx)}
                        className={`-mb-px flex items-center gap-2 border-b-2 px-0.5 py-3 text-sm whitespace-nowrap transition-colors cursor-pointer ${
                            active ? "border-amber font-medium text-ink" : "border-transparent text-muted hover:text-ink"
                        }`}
                    >
                        {text}
                        {count !== undefined && (
                            <span className="rounded-full bg-sunken px-2 text-xs tabular text-muted">{count}</span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}


export function Wordmark({ className = "", inverse = false }) {
    return (
        <span
            className={`font-display text-[22px] font-bold tracking-[-0.035em] ${inverse ? "text-on-inverse" : "text-ink"} ${className}`}
        >
            twende<span className="text-amber">.</span>
        </span>
    );
}


export function RoadDashes({ count = 7, vertical = false, className = "" }) {
    return (
        <div aria-hidden className={`flex ${vertical ? "flex-col" : ""} gap-[18px] ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
                <span key={i} className={`rounded-full bg-amber ${vertical ? "h-[22px] w-2" : "h-2 w-[22px]"}`} />
            ))}
        </div>
    );
}

export function Avatar({ name = "", size = "md" }) {
    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join("");
    const s = size === "sm" ? "size-8 text-xs" : "size-10 text-sm";
    return (
        <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-amber-tint font-medium text-amber-text ${s}`}>
            {initials || "?"}
        </span>
    );
}

export function Stat({ label, children, className = "" }) {
    return (
        <div className={className}>
            <p className="text-[13px] text-muted">{label}</p>
            <p className="t-amount mt-0.5 text-ink">{children}</p>
        </div>
    );
}


export function SummaryStrip({ items, loading = false, className = "mb-6" }) {
    const gridCols =
        items.length === 3
            ? "grid-cols-1 sm:grid-cols-3"
            : { 2: "grid-cols-2 lg:grid-cols-2", 4: "grid-cols-2 lg:grid-cols-4", 5: "grid-cols-2 lg:grid-cols-5" }[items.length] ??
              "grid-cols-2 lg:grid-cols-4";
    return (
        <Card tone="navy" padded={false} className={className}>
            <dl className={`grid ${gridCols}`}>
                {items.map(([term, value], i) => (
                    <div
                        key={term}
                        className={`min-w-0 px-5 py-4 md:px-6 md:py-5 ${i > 0 ? "border-t border-line sm:border-t-0 lg:border-l lg:border-line" : ""} ${
                            items.length !== 3 && i >= 2 ? "border-t border-line lg:border-t-0" : ""
                        }`}
                    >
                        <dt className="flex items-center gap-2 truncate text-xs text-muted">
                            {i === 0 && <span className="size-1.5 shrink-0 rounded-full bg-amber" aria-hidden />}
                            {term}
                        </dt>
                        <dd className="mt-1.5 break-words text-lg font-semibold tracking-tight tabular text-ink sm:text-xl">
                            {loading ? <span className="inline-block h-6 w-16 animate-pulse rounded bg-sunken" /> : value}
                        </dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}
