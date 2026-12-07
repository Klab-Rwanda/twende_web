import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowUUpLeftIcon,
    ArrowUpRightIcon,
    CalendarCheckIcon,
    CarProfileIcon,
    ClipboardTextIcon,
    FileXIcon,
    KeyIcon,
    PlusIcon,
    TruckIcon,
    WarningCircleIcon,
    WarningIcon,
    WrenchIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useActiveRentals, useAlerts, useBookings, useCustomers, useDashboard, useLookup, useVehicles } from "../../hooks/queries.js";
import { fmtTime, isSameDay, money, number, pct } from "../../lib/format.js";
import { alertConfig, alertKey } from "../../lib/alerts.js";
import { STATUS_TONES, VEHICLE_STATUS_META } from "../../lib/status.js";
import { Badge, Card, CardHeader, Kpi, Plate } from "../../components/ui/Display.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { EmptyState, ErrorState, Skeleton, Spinner } from "../../components/ui/Feedback.jsx";
import PlatformOverview from "../platform/PlatformOverview.jsx";

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}


function primaryAction(can) {
    if (can("booking.create")) return { to: "/bookings/new", label: "New booking", icon: PlusIcon };
    if (can("maintenance.create")) return { to: "/maintenance", label: "Open work orders", icon: WrenchIcon };
    if (can("invoice.view")) return { to: "/finance/invoices", label: "Review invoices", icon: ClipboardTextIcon };
    return null;
}

function Header() {
    const { user, can } = useAuth();
    const action = primaryAction(can);
    const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="t-h1">Dashboard</h1>
                <p className="mt-1 text-[13px] text-muted">
                    {greeting()}, {user?.name?.split(" ")[0]} · {today}
                </p>
            </div>
            {action && (
                <ButtonLink to={action.to} variant="primary" icon={action.icon}>
                    {action.label}
                </ButtonLink>
            )}
        </header>
    );
}


function Gauge({ value }) {
    const v = Math.max(0, Math.min(100, Number(value) || 0));
    return (
        <svg viewBox="0 0 200 112" className="mx-auto w-full max-w-[220px]" role="img" aria-label={`Utilization ${pct(v, 1)}`}>
            <path d="M 20 100 A 80 80 0 0 1 180 100" pathLength="100" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="18" strokeLinecap="round" />
            {v > 0 && (
                <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    pathLength="100"
                    fill="none"
                    stroke="var(--brand-amber)"
                    strokeWidth="18"
                    strokeLinecap="round"
                    strokeDasharray={`${v} 100`}
                />
            )}
            <text x="100" y="94" textAnchor="middle" fill="currentColor" style={{ font: "600 30px var(--font-sans)", letterSpacing: "-0.03em" }}>
                {pct(v, 0)}
            </text>
        </svg>
    );
}


function StatsCard({ data, loading }) {
    const { currency } = useAuth();
    const b = data?.business;
    return (
        <section className="flex flex-col rounded-2xl bg-inverse-surface p-6 text-on-inverse shadow-md">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-on-inverse">Business at a glance</h2>
                <Link to="/reports" className="inline-flex items-center gap-1 text-xs text-muted-inverse hover:text-on-inverse">
                    Reports <ArrowUpRightIcon className="size-3.5" aria-hidden />
                </Link>
            </div>
            <div className="mt-5 flex flex-1 flex-col items-center justify-center">
                {loading ? <div className="h-28 w-48 animate-pulse rounded-t-full bg-white/10" /> : <Gauge value={b?.utilization_rate_pct} />}
                <p className="mt-1 text-[13px] text-muted-inverse">Fleet utilization</p>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
                {[
                    ["Revenue", b && money(b.total_revenue, currency)],
                    ["Outstanding", b && money(b.total_outstanding, currency)],
                ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                        <dt className="text-xs text-muted-inverse">{label}</dt>
                        <dd className="mt-1 truncate text-base font-semibold tabular text-on-inverse">
                            {loading ? <span className="inline-block h-5 w-20 animate-pulse rounded bg-white/10" /> : (value ?? "—")}
                        </dd>
                    </div>
                ))}
            </dl>
            {b && (
                <p className="mt-4 flex items-center gap-2 text-xs text-muted-inverse">
                    <span className="size-1.5 rounded-full bg-amber" aria-hidden />
                    Contribution margin {money(b.vehicle_contribution_margin, currency)}
                </p>
            )}
        </section>
    );
}


function FleetCard({ fleet }) {
    const base = [
        ["AVAILABLE", fleet.available ?? 0],
        ["RESERVED", fleet.reserved ?? 0],
        ["RENTED", fleet.rented ?? 0],
        ["UNDER_MAINTENANCE", fleet.under_maintenance ?? 0],
        ["OUT_OF_SERVICE", fleet.out_of_service ?? 0],
    ];
    const parts = [...base];
    const extraCount = [
        ["RETURNED", fleet.returned],
        ["UNDER_INSPECTION", fleet.under_inspection],
        ["ACCIDENT", fleet.accident],
        ["SOLD_ARCHIVED", fleet.sold_archived],
    ];
    let matchedExtra = false;
    for (const [key, val] of extraCount) {
        if ((val ?? 0) > 0) {
            parts.push([key, val]);
            matchedExtra = true;
        }
    }
    const summed = parts.reduce((s, [, c]) => s + c, 0);
    const unaccounted = Math.max(0, (fleet.total_vehicles ?? 0) - summed);
    if (!matchedExtra && unaccounted > 0) {
        parts.push(["ACCIDENT", unaccounted]);
    }
    const total = Math.max(fleet.total_vehicles, 1);
    return (
        <Card className="flex flex-col">
            <CardHeader
                title="Fleet right now"
                description={`${number(fleet.total_vehicles)} vehicles · ${number(fleet.trucks_on_trip)} trucks on trip`}
                actions={
                    <ButtonLink to="/availability" size="sm" variant="outline" icon={CalendarCheckIcon}>
                        Availability
                    </ButtonLink>
                }
            />
            <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full" role="img" aria-label="Fleet status split">
                {parts.map(([status, count]) =>
                    count > 0 ? (
                        <div
                            key={status}
                            className={`${VEHICLE_STATUS_META[status].bar} h-full rounded-full`}
                            style={{ width: `${(count / total) * 100}%` }}
                        />
                    ) : null
                )}
                {fleet.total_vehicles === 0 && <div className="h-full w-full rounded-full bg-sunken" />}
            </div>
            <ul className="mt-6 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {parts.map(([status, count]) => {
                    const meta = VEHICLE_STATUS_META[status];
                    const lbl = status === "ACCIDENT" && !matchedExtra && unaccounted > 0 ? "Inspection / other" : meta.label;
                    return (
                        <li key={status} className="rounded-xl bg-sunken p-3.5">
                            <span className="flex items-center gap-2 text-xs text-muted">
                                <span className={`size-2 rounded-full ${meta.bar}`} aria-hidden />
                                {lbl}
                            </span>
                            <span className="mt-2 flex items-end justify-between">
                                <span className="text-xl font-semibold tabular text-ink">{number(count)}</span>
                                <meta.icon className="mb-1 size-4 text-muted/70" aria-hidden />
                            </span>
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
}

function TodayList({ title, icon, rows, empty, renderRow, to, viewAllTo }) {
    return (
        <Card padded={false} className="flex flex-col">
            <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3">
                <h2 className="t-h3">{title}</h2>
                <div className="flex items-center gap-2">
                    {viewAllTo && rows.length > 6 && (
                        <Link to={viewAllTo} className="text-xs font-medium text-link hover:underline">
                            View all ({rows.length})
                        </Link>
                    )}
                    <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-sunken px-2 text-xs tabular text-muted">
                        {rows.length}
                    </span>
                </div>
            </div>
            {rows.length === 0 ? (
                <EmptyState icon={icon} title={empty} className="py-10" />
            ) : (
                <ul className="flex flex-col gap-2 px-3 pb-3">
                    {rows.slice(0, 6).map((r) => (
                        <li key={r.id}>
                            <Link
                                to={to(r)}
                                className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition-colors hover:bg-sunken"
                            >
                                {renderRow(r)}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

export default function Dashboard() {
    const { can, isPlatformAdmin, currency } = useAuth();
    const dash = useDashboard({ enabled: can("report.view") && !isPlatformAdmin });
    const bookings = useBookings({}, { enabled: can("booking.view") && !isPlatformAdmin });
    const rentals = useActiveRentals({ enabled: can("contract.view") && !isPlatformAdmin });
    const alerts = useAlerts({ enabled: can("alert.view") && !isPlatformAdmin });
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") && !isPlatformAdmin });
    const customers = useCustomers({}, { enabled: can("customer.view") && !isPlatformAdmin });
    const vehicleById = useLookup(vehicles.data);
    const customerById = useLookup(customers.data);

    const [now] = useState(() => new Date());
    const pickupsToday = useMemo(
        () =>
            (bookings.data ?? [])
                .filter((b) => b.status === "CONFIRMED" && isSameDay(b.start_datetime, now))
                .sort((a, b) => new Date(a.start_datetime) - new Date(b.start_datetime)),
        [bookings.data, now]
    );
    const returnsToday = (rentals.data ?? []).filter(
        (c) => isSameDay(c.expected_return_datetime, now) && new Date(c.expected_return_datetime) >= now
    );
    const overdue = (rentals.data ?? []).filter((c) => new Date(c.expected_return_datetime) < now);

    if (isPlatformAdmin) return <PlatformOverview />;

    const vehicleLabel = (id) => {
        const v = vehicleById.get(id);
        return v ? <Plate>{v.plate_number}</Plate> : <span className="text-xs text-muted">Vehicle</span>;
    };
    const customerName = (id) => customerById.get(id)?.name ?? "Customer";
    const time = (iso) => <span className="w-11 shrink-0 text-[13px] tabular text-muted">{fmtTime(iso)}</span>;

    const d = dash.data;

    return (
        <>
            <Header />

            {dash.isError && (
                <Card className="mb-6">
                    <ErrorState error={dash.error} onRetry={dash.refetch} />
                </Card>
            )}

            {can("report.view") && (
                <>
                    <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                        {d ? <FleetCard fleet={d.fleet} /> : <Skeleton className="h-64" />}
                        <StatsCard data={d} loading={dash.isLoading} />
                    </div>

                    <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {d ? (
                            <>
                                <Kpi label="Active rentals" value={number(d.operations.active_rentals)} icon={KeyIcon} tone="blue" to="/rentals" />
                                <Kpi
                                    label="Overdue"
                                    value={number(d.operations.overdue_rentals)}
                                    icon={WarningCircleIcon}
                                    tone={d.operations.overdue_rentals ? "danger" : undefined}
                                    to="/rentals/returns"
                                />
                                <Kpi label="Service due" value={number(d.operations.maintenance_due)} icon={WrenchIcon} tone="violet" to="/maintenance" />
                                <Kpi
                                    label="Expiring documents"
                                    value={number(d.operations.expiring_documents)}
                                    icon={FileXIcon}
                                    tone={d.operations.expiring_documents ? "amber" : undefined}
                                    to="/maintenance"
                                />
                            </>
                        ) : (
                            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px]" />)
                        )}
                    </div>

                    {d && (
                        <Card className="mb-6" padded={false}>
                            <dl className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
                                {[
                                    ["Deposits held", money(d.business.deposits_held, currency)],
                                    ["Rental days", number(d.business.total_rental_days)],
                                    ["Average daily rate", money(d.business.average_daily_rate, currency)],
                                    ["Revenue per available vehicle-day", money(d.business.rev_pav, currency)],
                                ].map(([label, value]) => (
                                    <div key={label} className="min-w-0 px-5 py-4">
                                        <dt className="truncate text-xs text-muted">{label}</dt>
                                        <dd className="t-amount mt-1 truncate text-ink">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Card>
                    )}
                </>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                {can("booking.view") && (
                    <TodayList
                        title="Pickups today"
                        icon={CarProfileIcon}
                        rows={pickupsToday}
                        empty="No pickups scheduled today"
                        to={(b) => `/bookings/${b.id}`}
                        viewAllTo="/bookings"
                        renderRow={(b) => (
                            <>
                                {time(b.start_datetime)}
                                <span className="flex-1 truncate text-sm text-ink">{customerName(b.customer_id)}</span>
                                {b.vehicle_id ? vehicleLabel(b.vehicle_id) : <Badge tone="blue">Category</Badge>}
                            </>
                        )}
                    />
                )}
                {can("contract.view") && (
                    <TodayList
                        title="Returns due today"
                        icon={ArrowUUpLeftIcon}
                        rows={returnsToday}
                        empty="No returns due today"
                        to={(c) => `/rentals/${c.id}`}
                        viewAllTo="/rentals/returns"
                        renderRow={(c) => (
                            <>
                                {time(c.expected_return_datetime)}
                                <span className="flex-1 truncate text-sm text-ink">{customerName(c.customer_id)}</span>
                                {vehicleLabel(c.vehicle_id)}
                            </>
                        )}
                    />
                )}
                {can("contract.view") && (
                    <TodayList
                        title="Overdue rentals"
                        icon={WarningIcon}
                        rows={overdue}
                        empty="Nothing overdue"
                        to={(c) => `/rentals/${c.id}`}
                        viewAllTo="/rentals/returns"
                        renderRow={(c) => (
                            <>
                                <span className="size-2 shrink-0 rounded-full bg-danger" aria-label="Overdue" />
                                <span className="flex-1 truncate text-sm text-ink">{customerName(c.customer_id)}</span>
                                {vehicleLabel(c.vehicle_id)}
                            </>
                        )}
                    />
                )}
            </div>

            {can("alert.view") && (
                <Card className="mt-6" padded={false}>
                    <div className="flex items-center justify-between px-5 pt-5 pb-3">
                        <h2 className="t-h3">Alerts</h2>
                        {(alerts.data ?? []).length > 0 && (
                            <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-sunken px-2 text-xs tabular text-muted">
                                {alerts.data.length}
                            </span>
                        )}
                    </div>
                    {alerts.isError ? (
                        <ErrorState error={alerts.error} onRetry={alerts.refetch} />
                    ) : alerts.isLoading ? (
                        <Spinner label="Loading alerts" className="py-10" />
                    ) : (alerts.data ?? []).length === 0 ? (
                        <EmptyState icon={TruckIcon} title="All clear: no alerts" className="py-10" />
                    ) : (
                        <ul className="divide-y divide-line border-t border-line">
                            {alerts.data.map((a) => {
                                const cfg = alertConfig(a);
                                const dest = cfg.to(a);
                                const tone = STATUS_TONES.severity[a.severity] ?? "neutral";
                                const labelText = a.severity ? a.severity.charAt(0) + a.severity.slice(1).toLowerCase() : "Alert";
                                const inner = (
                                    <>
                                        <Badge tone={tone}>{labelText}</Badge>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-ink">{a.title}</p>
                                            <p className="mt-0.5 text-[13px] text-muted">{a.message}</p>
                                        </div>
                                        {dest && <span className="text-xs font-medium text-link">{cfg.action} →</span>}
                                    </>
                                );
                                return (
                                    <li key={alertKey(a)}>
                                        {dest ? (
                                            <Link to={dest} className="flex flex-wrap items-start gap-3 px-5 py-3.5 transition-colors hover:bg-sunken">
                                                {inner}
                                            </Link>
                                        ) : (
                                            <div className="flex flex-wrap items-start gap-3 px-5 py-3.5">{inner}</div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            )}
        </>
    );
}
