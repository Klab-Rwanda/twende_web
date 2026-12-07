import { Link } from "react-router-dom";
import { CalendarCheckIcon, ChartLineUpIcon, DeviceMobileIcon } from "@phosphor-icons/react";
import { Wordmark } from "../../components/ui/Display.jsx";

const POINTS = [
    [CalendarCheckIcon, "No double bookings"],
    [DeviceMobileIcon, "Handover on a phone"],
    [ChartLineUpIcon, "Profit per vehicle"],
];


function RoadArt() {
    return (
        <div aria-hidden className="relative h-44 w-72">
            <div className="absolute inset-x-0 bottom-8 h-14 -rotate-6 rounded-full bg-white/[0.06]">
                <div className="flex h-full items-center justify-around px-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className="h-1.5 w-7 rounded-full bg-amber/80" />
                    ))}
                </div>
            </div>
            <span className="absolute left-1/2 top-2 size-36 -translate-x-1/2 rounded-full bg-amber/10 blur-2xl" />

        </div>
    );
}


export function AuthSteps({ current }) {
    const steps = ["Company", "Owner"];
    return (
        <ol className="mb-6 flex items-center gap-2" aria-label="Sign-up steps">
            {steps.map((label, i) => {
                const n = i + 1;
                const active = n <= current;
                return (
                    <li key={label} className="flex items-center gap-2">
                        {i > 0 && <span className={`h-px w-5 ${active ? "bg-amber" : "bg-line"}`} aria-hidden />}
                        <span
                            className={`inline-flex size-5 items-center justify-center rounded-full text-[11px] font-medium ${active ? "bg-amber text-on-amber" : "bg-sunken text-muted"
                                }`}
                            aria-current={n === current ? "step" : undefined}
                        >
                            {n < current ? "✓" : n}
                        </span>
                        <span className={`text-xs ${n === current ? "font-medium text-ink" : "text-muted"}`}>{label}</span>
                    </li>
                );
            })}
        </ol>
    );
}


export default function AuthLayout({ children, headline = "Sign in to Twende", lead = "Rentals, fleet and finance in one place.", aside }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-bg p-3 sm:p-6">
            <div className="relative w-full max-w-[1080px] overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-line">

                <div className="surface-navy absolute inset-x-0 top-0 h-60 lg:h-[380px]" aria-hidden />

                <div className="relative grid gap-8 p-6 sm:p-10 lg:min-h-[580px] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 lg:p-12">
                    <div className="flex flex-col justify-between gap-8">
                        <div>
                            <Link to="/login" aria-label="Twende sign in" className="w-fit inline-block">
                                <Wordmark inverse />
                            </Link>
                            <div className="mt-10 flex items-end justify-between gap-6 lg:mt-16">
                                <div className="max-w-sm">
                                    <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white lg:text-[40px]">{headline}</h1>
                                    <p className="mt-3 text-[15px] text-white/70">{lead}</p>
                                </div>
                                <div className="hidden shrink-0 xl:block">
                                    <RoadArt />
                                </div>
                            </div>
                        </div>

                        <ul className="hidden gap-3 pt-4 lg:flex">
                            {POINTS.map(([Icon, label]) => (
                                <li key={label} className="flex flex-1 flex-col gap-3 rounded-2xl bg-sunken p-4">
                                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-tint text-amber-text">
                                        <Icon className="size-[18px]" weight="duotone" aria-hidden />
                                    </span>
                                    <span className="text-[13px] font-medium leading-snug text-ink">{label}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <main className="rounded-2xl bg-surface p-6 shadow-[0_20px_50px_-20px_rgba(15,30,60,0.35)] ring-1 ring-line sm:p-8">
                        <div className="mb-6 flex items-start justify-between gap-4 text-[13px]">
                            <span className="text-muted">
                                Welcome to <span className="font-semibold text-amber-text">Twende</span>
                            </span>
                            {aside && <span className="text-right text-muted">{aside}</span>}
                        </div>
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}


export function AuthHeading({ title, children }) {
    return (
        <div className="mb-6">
            <h2 className="text-[32px] font-semibold leading-none tracking-tight text-ink">{title}</h2>
            {children && <p className="mt-3 text-sm leading-relaxed text-muted">{children}</p>}
        </div>
    );
}
