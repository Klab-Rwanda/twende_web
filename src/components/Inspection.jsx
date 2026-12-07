import { CheckIcon, XIcon } from "@phosphor-icons/react";


export function FuelGauge({ value, onChange, label = "Fuel level" }) {
    const steps = Array.from({ length: 9 }, (_, i) => i / 8);
    const text = (v) => (v === 0 ? "E" : v === 1 ? "F" : `${v * 8}/8`);
    const currentIdx = steps.findIndex((v) => Math.abs((value ?? -1) - v) < 0.001);
    const onKeyDown = (e, idx) => {
        let next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(steps.length - 1, idx + 1);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(0, idx - 1);
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = steps.length - 1;
        if (next >= 0) {
            e.preventDefault();
            onChange(steps[next]);
            e.currentTarget.parentElement?.querySelectorAll('[role="radio"]')?.[next]?.focus();
        }
    };
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:gap-1" role="radiogroup">
                {steps.map((v, idx) => {
                    const active = Math.abs((value ?? -1) - v) < 0.001;
                    const filled = (value ?? -1) >= v - 0.001;
                    const focusable = currentIdx >= 0 ? active : idx === 0;
                    return (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            tabIndex={focusable ? 0 : -1}
                            aria-label={`Fuel ${text(v)}`}
                            onClick={() => onChange(v)}
                            onKeyDown={(e) => onKeyDown(e, idx)}
                            className={`flex h-12 min-w-11 items-end justify-center rounded-sm border pb-1 text-xs font-semibold transition cursor-pointer sm:flex-1 ${
                                filled ? "border-ink bg-ink text-ink-inverse" : "border-line-strong bg-surface text-muted"
                            } ${active ? "ring-2 ring-focus ring-offset-1 ring-offset-surface" : ""}`}
                        >
                            {text(v)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}


export function Checklist({ items, value = {}, onChange }) {
    const set = (key, v) => onChange({ ...value, [key]: v });
    return (
        <ul className="divide-y divide-line rounded-md border border-line">
            {items.map(([key, text]) => (
                <li key={key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="text-[15px] text-ink">{text}</span>
                    <div className="flex gap-1.5">
                        <button
                            type="button"
                            onClick={() => set(key, "ok")}
                            aria-pressed={value[key] === "ok"}
                            className={`inline-flex h-10 items-center gap-1 rounded-md border px-3 text-sm font-semibold cursor-pointer ${
                                value[key] === "ok" ? "border-success bg-success-bg text-success" : "border-line text-muted hover:bg-sunken"
                            }`}
                        >
                            <CheckIcon className="size-4" /> OK
                        </button>
                        <button
                            type="button"
                            onClick={() => set(key, "issue")}
                            aria-pressed={value[key] === "issue"}
                            className={`inline-flex h-10 items-center gap-1 rounded-md border px-3 text-sm font-semibold cursor-pointer ${
                                value[key] === "issue" ? "border-danger bg-danger-bg text-danger" : "border-line text-muted hover:bg-sunken"
                            }`}
                        >
                            <XIcon className="size-4" /> Issue
                        </button>
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function Stepper({ steps, current, onStep }) {
    return (
        <div className="mb-6">
            <p className="mb-2 text-sm font-semibold text-ink sm:hidden">
                Step {current + 1} of {steps.length} · {steps[current]}
            </p>
            <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
                {steps.map((s, i) => {
                    const done = i < current;
                    const active = i === current;
                    return (
                        <li key={s}>
                            <button
                                type="button"
                                disabled={!done}
                                aria-current={active ? "step" : undefined}
                                onClick={() => done && onStep(i)}
                                className={`flex w-full flex-col gap-1.5 text-left ${done ? "cursor-pointer" : "cursor-default"}`}
                            >
                                <span className={`h-1.5 rounded-full ${done ? "bg-success" : active ? "bg-amber" : "bg-sunken"}`} />
                                <span className={`hidden text-sm font-semibold sm:block ${active ? "text-ink" : "text-muted"}`}>
                                    {i + 1}. {s}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
