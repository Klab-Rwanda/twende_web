import { cloneElement, forwardRef, isValidElement, useEffect, useId, useRef, useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { label as humanize } from "../../lib/format.js";

const control =
    "w-full rounded-lg border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 outline-none transition " +
    "hover:border-line-strong/50 focus:border-focus focus:ring-4 focus:ring-focus/10 disabled:bg-sunken disabled:text-muted";

const border = (error) => (error ? "border-danger ring-2 ring-danger/15" : "border-line-input");


export function Field({ label, error, hint, required, children, className = "", id: givenId }) {
    const autoId = useId();
    const id = givenId || autoId;
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
    const wrapperRef = useRef(null);
    const errText = error ? (error.message || String(error)) : "";

    useEffect(() => {
        if (!errText || !wrapperRef.current) return;
        if (document.querySelector('[data-field-error="true"]') === wrapperRef.current) {
            wrapperRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
            wrapperRef.current
                .querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])")
                ?.focus({ preventScroll: true });
        }
    }, [errText]);

    const rendered =
        typeof children === "function"
            ? children({ id, describedBy, invalid: !!error })
            : isValidElement(children)
              ? cloneElement(children, {
                    ...(children.props.id ? {} : { id }),
                    ...(describedBy && !children.props["aria-describedby"] ? { "aria-describedby": describedBy } : {}),
                    ...(error && children.props.error === undefined ? { error } : {}),
                })
              : children;

    return (
        <div ref={wrapperRef} data-field-error={error ? "true" : undefined} className={`flex flex-col gap-1.5 ${className}`}>
            {label && (
                <label htmlFor={id} className="text-[13px] font-medium text-ink">
                    {label}
                    {required && <span className="text-danger"> *</span>}
                </label>
            )}
            {rendered}
            {error ? (
                <p id={`${id}-error`} className="text-[13px] text-danger" role="alert">
                    {error.message || error}
                </p>
            ) : (
                hint && (
                    <p id={`${id}-hint`} className="text-[13px] text-muted">
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}

export const Input = forwardRef(function Input({ error, className = "", ...props }, ref) {
    return <input ref={ref} className={`${control} h-10 ${border(error)} ${className}`} aria-invalid={!!error} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ error, className = "", rows = 3, ...props }, ref) {
    return (
        <textarea
            ref={ref}
            rows={rows}
            className={`${control} py-2.5 ${border(error)} ${className}`}
            aria-invalid={!!error}
            {...props}
        />
    );
});


export const Select = forwardRef(function Select({ error, options = [], placeholder, className = "", ...props }, ref) {
    return (
        <select ref={ref} className={`${control} h-10 pr-8 ${border(error)} ${className}`} aria-invalid={!!error} {...props}>
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map((opt) => {
                const [value, text] = Array.isArray(opt)
                    ? opt
                    : typeof opt === "object"
                      ? [opt.value, opt.label]
                      : [opt, humanize(opt)];
                return (
                    <option key={value} value={value}>
                        {text}
                    </option>
                );
            })}
        </select>
    );
});

export const Checkbox = forwardRef(function Checkbox({ label, description, error, className = "", ...props }, ref) {
    return (
        <div className={className}>
            <label className="flex cursor-pointer items-start gap-3">
                <input
                    ref={ref}
                    type="checkbox"
                    aria-invalid={!!error}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--brand-navy)] dark:accent-[var(--brand-amber)]"
                    {...props}
                />
                <span>
                    <span className="block text-sm text-ink">{label}</span>
                    {description && <span className="block text-[13px] text-muted">{description}</span>}
                </span>
            </label>
            {error && (
                <p className="mt-1 text-[13px] text-danger" role="alert">
                    {error.message || error}
                </p>
            )}
        </div>
    );
});


export const TextField = forwardRef(function TextField({ label, error, hint, required, className, type, ...props }, ref) {
    const [showPwd, setShowPwd] = useState(false);
    const isPassword = type === "password";
    return (
        <Field label={label} error={error} hint={hint} required={required} className={className}>
            {({ id, describedBy }) =>
                isPassword ? (
                    <div className="relative">
                        <Input
                            id={id}
                            ref={ref}
                            type={showPwd ? "text" : "password"}
                            error={error}
                            aria-describedby={describedBy}
                            className="pr-10"
                            {...props}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPwd((v) => !v)}
                            aria-label={showPwd ? "Hide password" : "Show password"}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted hover:text-ink cursor-pointer"
                        >
                            {showPwd ? <EyeSlashIcon className="size-4" aria-hidden /> : <EyeIcon className="size-4" aria-hidden />}
                        </button>
                    </div>
                ) : (
                    <Input id={id} ref={ref} type={type} error={error} aria-describedby={describedBy} {...props} />
                )
            }
        </Field>
    );
});

export const SelectField = forwardRef(function SelectField(
    { label, error, hint, required, className, options, placeholder, ...props },
    ref
) {
    return (
        <Field label={label} error={error} hint={hint} required={required} className={className}>
            {({ id, describedBy }) => (
                <Select
                    id={id}
                    ref={ref}
                    error={error}
                    options={options}
                    placeholder={placeholder}
                    aria-describedby={describedBy}
                    {...props}
                />
            )}
        </Field>
    );
});

export const TextareaField = forwardRef(function TextareaField({ label, error, hint, required, className, ...props }, ref) {
    return (
        <Field label={label} error={error} hint={hint} required={required} className={className}>
            {({ id, describedBy }) => <Textarea id={id} ref={ref} error={error} aria-describedby={describedBy} {...props} />}
        </Field>
    );
});

export function FormGrid({ children, cols = 2, className = "" }) {
    const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols];
    return <div className={`grid grid-cols-1 gap-4 ${grid} ${className}`}>{children}</div>;
}

export function FormSection({ title, description, children, className = "" }) {
    return (
        <section className={`flex flex-col gap-4 ${className}`}>
            <div>
                <h3 className="t-h4">{title}</h3>
                {description && <p className="text-[13px] text-muted">{description}</p>}
            </div>
            {children}
        </section>
    );
}
