import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { SpinnerGapIcon } from "@phosphor-icons/react";

const VARIANTS = {

    primary: "bg-amber text-on-amber hover:bg-amber-hover active:bg-amber-pressed",

    secondary: "bg-ink text-ink-inverse hover:opacity-90",
    outline: "border border-line-input bg-surface text-ink hover:bg-sunken hover:border-line-strong/50",
    ghost: "text-muted hover:bg-sunken hover:text-ink",
    danger: "bg-danger text-white hover:opacity-90 dark:text-navy",
    "danger-outline": "border border-danger/60 text-danger hover:bg-danger-bg",
    inverse: "bg-white/10 text-on-inverse hover:bg-white/15",
};

const SIZES = {
    sm: "h-8 px-3 text-[13px] gap-1.5",
    md: "h-10 px-4 text-sm gap-2",
    lg: "h-11 px-5 text-sm gap-2",
    icon: "h-10 w-10 justify-center",
};

function buttonClass({ variant = "outline", size = "md", className = "" } = {}) {
    return [
        "inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer select-none",
        VARIANTS[variant],
        SIZES[size],
        className,
    ].join(" ");
}

export const Button = forwardRef(function Button(
    { variant = "outline", size = "md", loading = false, icon: Icon, children, className, type = "button", ...props },
    ref
) {
    return (
        <button
            ref={ref}
            type={type}
            className={buttonClass({ variant, size, className })}
            disabled={loading || props.disabled}
            {...props}
        >
            {loading ? (
                <SpinnerGapIcon className="size-4 animate-spin" aria-hidden />
            ) : (
                Icon && <Icon className="size-4 shrink-0" aria-hidden />
            )}
            {children}
        </button>
    );
});

export function ButtonLink({ to, variant = "outline", size = "md", icon: Icon, children, className }) {
    return (
        <Link to={to} className={buttonClass({ variant, size, className })}>
            {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
            {children}
        </Link>
    );
}

export function IconButton({ label, icon: Icon, className = "", ...props }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={`inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink transition-colors cursor-pointer ${className}`}
            {...props}
        >
            <Icon className="size-[18px]" aria-hidden />
        </button>
    );
}
