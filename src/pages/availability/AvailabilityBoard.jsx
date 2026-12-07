import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
    CalendarIcon,
    CaretLeftIcon,
    CaretRightIcon,
    PlusIcon,
    WarningIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import {
    useBookings,
    useBranches,
    useCategories,
    useContracts,
    useCustomers,
    useLookup,
    useVehicles,
    useWorkOrders,
} from "../../hooks/queries.js";
import { categoryCapacity, searchAvailability } from "../../api/operations.js";
import { addDays, fmtDate, fmtDateTime, startOfDay, toDateInput, toIso, toLocalInput } from "../../lib/format.js";
import { VEHICLE_STATUS_META, isOutOnRent } from "../../lib/status.js";
import { Badge, Card, PageHeader, Plate, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, Input, Select, TextField, SelectField } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";

const DAY = 86400000;


function useBlocks(enabledFor) {
    const bookings = useBookings({}, { enabled: enabledFor.booking });
    const contracts = useContracts({}, { enabled: enabledFor.contract });
    const orders = useWorkOrders({}, { enabled: enabledFor.maintenance });

    const blocks = useMemo(() => {
        const out = [];
        (bookings.data ?? [])
            .filter((b) => b.vehicle_id && ["DRAFT", "CONFIRMED"].includes(b.status))
            .forEach((b) =>
                out.push({
                    id: `b-${b.id}`,
                    vehicleId: b.vehicle_id,
                    start: new Date(b.start_datetime),
                    end: new Date(b.end_datetime),
                    kind: "RESERVED",
                    title: `Booking ${b.booking_number}`,
                    link: `/bookings/${b.id}`,
                    customerId: b.customer_id,
                })
            );
        (contracts.data ?? [])
            .filter((c) => isOutOnRent(c) || c.status === "DRAFT")
            .forEach((c) =>
                out.push({
                    id: `c-${c.id}`,
                    vehicleId: c.vehicle_id,
                    start: new Date(c.start_datetime),
                    end: new Date(c.actual_return_datetime || c.expected_return_datetime),
                    kind: isOutOnRent(c) ? "RENTED" : "RESERVED",
                    title: `Contract ${c.contract_number}`,
                    link: `/rentals/${c.id}`,
                    customerId: c.customer_id,
                })
            );
        (orders.data ?? [])
            .filter((o) => ["SCHEDULED", "IN_PROGRESS", "DRAFT"].includes(o.status))
            .forEach((o) => {
                const start = startOfDay(new Date(o.start_date));
                const end = o.estimated_completion_date ? addDays(startOfDay(new Date(o.estimated_completion_date)), 1) : addDays(start, 1);
                out.push({
                    id: `w-${o.id}`,
                    vehicleId: o.vehicle_id,
                    start,
                    end,
                    kind: "UNDER_MAINTENANCE",
                    title: `Work order ${o.order_number} · ${o.garage_name}`,
                    link: "/maintenance",
                });
            });
        return out;
    }, [bookings.data, contracts.data, orders.data]);

    return { blocks, loading: bookings.isLoading || contracts.isLoading || orders.isLoading, error: bookings.error || contracts.error || orders.error };
}


function findConflicts(blocks) {
    const ids = new Set();
    const byVehicle = new Map();
    blocks.forEach((b) => byVehicle.set(b.vehicleId, [...(byVehicle.get(b.vehicleId) ?? []), b]));
    byVehicle.forEach((list) => {
        const sorted = [...list].sort((a, b) => a.start - b.start);
        for (let i = 0; i < sorted.length; i++)
            for (let j = i + 1; j < sorted.length && sorted[j].start < sorted[i].end; j++) {

                const dup = sorted[i].customerId && sorted[i].customerId === sorted[j].customerId && Math.abs(sorted[i].start - sorted[j].start) < DAY;
                if (!dup) {
                    ids.add(sorted[i].id);
                    ids.add(sorted[j].id);
                }
            }
    });
    return ids;
}

function Board({ from, days, vehicles, blocks, conflicts, categories, customers, onBook, canBook }) {
    const to = addDays(from, days);
    const span = to - from;
    const dayWidth = days <= 7 ? 112 : days <= 14 ? 64 : 36;
    const today = startOfDay();
    const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
    const byVehicle = useMemo(() => {
        const m = new Map();
        blocks.forEach((b) => b.end > from && b.start < to && m.set(b.vehicleId, [...(m.get(b.vehicleId) ?? []), b]));
        return m;
    }, [blocks, from, to]);

    return (
        <div className="max-h-[70vh] overflow-auto scroll-thin">
            <div style={{ minWidth: 240 + dayWidth * days }}>

                <div className="sticky top-0 z-20 flex border-b border-line bg-sunken">
                    <div className="sticky left-0 z-30 w-60 shrink-0 border-r border-line bg-sunken px-4 py-2 text-xs font-normal text-muted">
                        Vehicle
                    </div>
                    {dates.map((d, idx) => {
                        const isToday = d.getTime() === today.getTime();
                        const weekend = [0, 6].includes(d.getDay());
                        const showMonth = idx === 0 || d.getDate() === 1;
                        return (
                            <div
                                key={d.toISOString()}
                                style={{ width: dayWidth }}
                                className={`shrink-0 border-r border-line px-1 py-2 text-center text-xs ${isToday ? "bg-amber-tint font-bold text-amber-text" : weekend ? "text-muted" : "text-ink"}`}
                            >
                                <div className="font-semibold">
                                    {showMonth ? d.toLocaleDateString("en-GB", { month: "short" }) : d.toLocaleDateString("en-GB", { weekday: days > 14 ? "narrow" : "short" })}
                                </div>
                                <div className="tabular">{d.getDate()}</div>
                            </div>
                        );
                    })}
                </div>


                {vehicles.map((v) => {
                    const rowBlocks = byVehicle.get(v.id) ?? [];
                    const grounded = ["OUT_OF_SERVICE", "ACCIDENT", "SOLD_ARCHIVED"].includes(v.status);
                    return (
                        <div key={v.id} className="group flex border-b border-line">
                            <div className="sticky left-0 z-[5] flex w-60 shrink-0 flex-col justify-center gap-1 border-r border-line bg-surface px-4 py-2 group-hover:bg-sunken">
                                <div className="flex items-center gap-2">
                                    <Plate>{v.plate_number}</Plate>
                                    <StatusBadge kind="vehicle" value={v.status} />
                                </div>
                                <p className="truncate text-xs text-muted">
                                    {v.make} {v.model} · {categories.get(v.category_id)?.name ?? "—"}
                                </p>
                            </div>
                            <div className="relative flex" style={{ width: dayWidth * days }}>
                                {dates.map((d) => (
                                    <button
                                        key={d.toISOString()}
                                        type="button"
                                        disabled={!canBook || grounded || d < today}
                                        onClick={() => onBook(v, d)}
                                        style={{ width: dayWidth }}
                                        className={`h-14 shrink-0 border-r border-line/60 ${[0, 6].includes(d.getDay()) ? "bg-sunken/40" : ""} enabled:cursor-pointer enabled:hover:bg-blue-tint`}
                                        aria-label={`Book ${v.plate_number} from ${fmtDate(d)}`}
                                    />
                                ))}
                                {grounded && (
                                    <div
                                        className={`pointer-events-none absolute inset-y-2 left-0 right-0 flex items-center rounded-sm px-2 text-xs font-semibold text-on-status opacity-95 ${VEHICLE_STATUS_META[v.status].bar}`}
                                    >
                                        <span className="rounded bg-black/25 px-1.5 py-0.5 text-white">
                                            {VEHICLE_STATUS_META[v.status].label}
                                            {v.status_reason ? ` · ${v.status_reason}` : ""}
                                        </span>
                                    </div>
                                )}
                                {rowBlocks.map((b) => {
                                    const left = Math.max(0, (b.start - from) / span) * 100;
                                    const right = Math.min(1, (b.end - from) / span) * 100;
                                    const meta = VEHICLE_STATUS_META[b.kind];
                                    const conflict = conflicts.has(b.id);
                                    const who = b.customerId ? customers.get(b.customerId)?.name : null;
                                    return (
                                        <a
                                            key={b.id}
                                            href={b.link}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                onBook(null, null, b.link);
                                            }}
                                            title={`${b.title}${who ? ` · ${who}` : ""}\n${fmtDateTime(b.start)} → ${fmtDateTime(b.end)}${conflict ? "\nConflict: overlapping period" : ""}`}
                                            style={{ left: `${left}%`, width: `max(${right - left}%, 6px)` }}
                                            className={`absolute inset-y-2.5 flex items-center gap-1 overflow-hidden rounded-sm px-2 text-xs font-semibold whitespace-nowrap shadow-sm ${meta.bar} ${
                                                meta.onAmber ? "text-on-amber ring-1 ring-amber-text" : "text-on-status"
                                            } ${conflict ? "ring-2 ring-danger ring-offset-1 ring-offset-surface" : ""}`}
                                        >
                                            {conflict ? <WarningIcon className="size-3.5 shrink-0" /> : <meta.icon className="size-3.5 shrink-0" />}
                                            <span className="truncate">{who ?? b.title}</span>
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function Legend() {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
            {["AVAILABLE", "RESERVED", "RENTED", "UNDER_MAINTENANCE", "ACCIDENT", "OUT_OF_SERVICE"].map((s) => {
                const m = VEHICLE_STATUS_META[s];
                return (
                    <li key={s} className="flex items-center gap-1.5">
                        <span className={`inline-flex size-5 items-center justify-center rounded-sm ${m.bar} ${m.onAmber ? "text-on-amber ring-1 ring-amber-text" : "text-on-status"}`}>
                            <m.icon className="size-3" aria-hidden />
                        </span>
                        {m.label}
                    </li>
                );
            })}
            <li className="flex items-center gap-1.5">
                <span className="inline-flex size-5 items-center justify-center rounded-sm ring-2 ring-danger text-danger">
                    <WarningIcon className="size-3" aria-hidden />
                </span>
                Conflict
            </li>
        </ul>
    );
}


function CapacityTable({ from, days, branchId }) {
    const params = { start_date: toDateInput(from), end_date: toDateInput(addDays(from, days - 1)), branch_id: branchId || undefined };
    const q = useQuery({ queryKey: ["capacity", params], queryFn: () => categoryCapacity(params) });
    if (q.isLoading) return <Spinner />;
    if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
    const rows = new Map();
    (q.data ?? []).forEach((c) => rows.set(c.category_id, { name: c.category_name, days: { ...(rows.get(c.category_id)?.days ?? {}), [c.date]: c } }));
    if (rows.size === 0) return <EmptyState title="No categories yet" description="Add vehicle categories and vehicles to see capacity." />;
    const dates = Array.from({ length: days }, (_, i) => toDateInput(addDays(from, i)));
    return (
        <div className="overflow-x-auto scroll-thin">
            <table className="w-full text-sm">
                <thead>
                    <tr className="bg-sunken">
                        <th className="sticky left-0 bg-sunken px-4 py-2 text-left text-xs font-normal text-muted">Category</th>
                        {dates.map((d, idx) => {
                            const dt = new Date(d);
                            const showMonth = idx === 0 || dt.getDate() === 1;
                            return (
                                <th key={d} className="px-2 py-2 text-center text-xs font-semibold text-muted tabular">
                                    {showMonth ? dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : dt.getDate()}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {[...rows.values()].map((r) => (
                        <tr key={r.name} className="border-t border-line">
                            <td className="sticky left-0 bg-surface px-4 py-2 font-semibold whitespace-nowrap text-ink">{r.name}</td>
                            {dates.map((d) => {
                                const c = r.days[d];
                                const free = c?.available_vehicles ?? 0;
                                return (
                                    <td key={d} className="px-2 py-2 text-center tabular" title={c ? `${free} of ${c.total_vehicles} free` : ""}>
                                        <span className={`inline-block min-w-8 rounded-sm px-1.5 py-0.5 font-semibold ${free === 0 ? "bg-danger-bg text-danger" : "bg-green-tint text-green"}`}>
                                            {c ? `${free}/${c.total_vehicles}` : "—"}
                                        </span>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}


function FreeSearch({ categories, branches, onBook, canBook }) {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const { register, handleSubmit } = useForm({
        defaultValues: {
            start_datetime: toLocalInput(start),
            end_datetime: toLocalInput(addDays(start, 3)),
            category_id: "",
            branch_id: "",
            vehicle_class: "",
            min_seats: "",
            min_payload_tonnes: "",
        },
    });
    const [query, setQuery] = useState(null);
    const q = useQuery({ queryKey: ["availability-search", query], queryFn: () => searchAvailability(query), enabled: !!query });

    const submit = (d) =>
        setQuery({
            start_datetime: toIso(d.start_datetime),
            end_datetime: toIso(d.end_datetime),
            category_id: d.category_id || undefined,
            branch_id: d.branch_id || undefined,
            vehicle_class: d.vehicle_class || undefined,
            min_seats: d.min_seats ? Number(d.min_seats) : undefined,
            min_payload_tonnes: d.min_payload_tonnes ? Number(d.min_payload_tonnes) : undefined,
        });

    return (
        <>
            <form onSubmit={handleSubmit(submit)} className="grid gap-4 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-4 md:p-6">
                <TextField label="Pickup" type="datetime-local" {...register("start_datetime")} />
                <TextField label="Return" type="datetime-local" {...register("end_datetime")} />
                <SelectField label="Category" placeholder="Any category" options={categories.map((c) => [c.id, c.name])} {...register("category_id")} />
                <SelectField label="Branch" placeholder="Any branch" options={branches.map((b) => [b.id, b.name])} {...register("branch_id")} />
                <SelectField label="Type" placeholder="Cars and trucks" options={["CAR", "TRUCK"]} {...register("vehicle_class")} />
                <TextField label="Seats at least" type="number" min="1" {...register("min_seats")} />
                <TextField label="Payload at least (t)" type="number" min="0" step="0.1" {...register("min_payload_tonnes")} />
                <div className="flex items-end">
                    <Button type="submit" variant="secondary" icon={CalendarIcon} loading={q.isFetching} className="w-full">
                        Find free vehicles
                    </Button>
                </div>
            </form>
            {!query ? (
                <EmptyState icon={CalendarIcon} title="Search a period" description="Only vehicles with no conflicts, valid documents and no critical maintenance are shown as free." />
            ) : (
                <DataTable
                    query={q}
                    rowKey={(r) => r.vehicle_id}
                    empty={<EmptyState title="No vehicles match" description="Try other dates or a different category." />}
                    columns={[
                        { key: "plate", header: "Vehicle", cell: (r) => (<span className="flex items-center gap-2"><Plate>{r.plate_number}</Plate>{r.make} {r.model}</span>) },
                        { key: "cat", header: "Category", cell: (r) => r.category_name },
                        { key: "status", header: "Status", cell: (r) => <StatusBadge kind="vehicle" value={r.current_status} /> },
                        {
                            key: "free",
                            header: "Period",
                            cell: (r) => (r.is_available ? <Badge tone="green">Free</Badge> : <Badge tone="danger" icon={WarningIcon}>{r.conflict_reason || "Not free"}</Badge>),
                        },
                        {
                            key: "act",
                            header: "",
                            align: "right",
                            cell: (r) =>
                                r.is_available && canBook ? (
                                    <Button size="sm" icon={PlusIcon} onClick={() => onBook({ id: r.vehicle_id, category_id: r.category_id }, new Date(query.start_datetime), null, query.end_datetime)}>
                                        Book
                                    </Button>
                                ) : null,
                        },
                    ]}
                />
            )}
        </>
    );
}

export default function AvailabilityBoard() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [tab, setTab] = useState("board");
    const [from, setFrom] = useState(() => startOfDay());
    const [days, setDays] = useState(14);
    const [filters, setFilters] = useState({ branch: "", category: "", status: "", q: "" });

    const vehicles = useVehicles();
    const categories = useCategories();
    const branches = useBranches();
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const categoryById = useLookup(categories.data);
    const customerById = useLookup(customers.data);
    const { blocks, loading, error } = useBlocks({
        booking: can("booking.view"),
        contract: can("contract.view"),
        maintenance: can("maintenance.view"),
    });
    const conflicts = useMemo(() => findConflicts(blocks), [blocks]);
    const canBook = can("booking.create");

    const list = (vehicles.data ?? [])
        .filter((v) => v.status !== "SOLD_ARCHIVED")
        .filter((v) => !filters.branch || v.branch_id === filters.branch)
        .filter((v) => !filters.category || v.category_id === filters.category)
        .filter((v) => !filters.status || v.status === filters.status)
        .filter((v) => !filters.q || `${v.plate_number} ${v.make} ${v.model}`.toLowerCase().includes(filters.q.toLowerCase()))
        .sort((a, b) => a.plate_number.localeCompare(b.plate_number));

    const book = (vehicle, date, link, endIso) => {
        if (link) return navigate(link);
        const start = new Date(date);
        if (start.getHours() === 0) start.setHours(9);
        const params = new URLSearchParams({ vehicle: vehicle.id, category: vehicle.category_id, start: start.toISOString() });
        if (endIso) params.set("end", endIso);
        navigate(`/bookings/new?${params}`);
    };

    const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
    const conflictCount = [...conflicts].length;

    return (
        <>
            <PageHeader
                overline="Operate"
                title="Availability board"
                description="Vehicles by day, coloured by status. Click a free day to start a booking."
            />
            <SummaryStrip
                loading={vehicles.isLoading}
                items={[
                    ["Vehicles on the board", list.length],
                    ["Available now", list.filter((v) => v.status === "AVAILABLE").length],
                    ["Booked periods", loading ? "…" : blocks.length],
                    ["Double bookings", conflictCount],
                ]}
            />
            <Tabs
                className="mb-4"
                value={tab}
                onChange={setTab}
                tabs={[
                    ["board", "Board"],
                    ["search", "Find free vehicles"],
                    ["capacity", "Category capacity"],
                ]}
            />

            {tab === "board" && (
                <Card padded={false}>
                    <Toolbar>
                        <div className="flex items-end gap-1">
                            <Button size="icon" aria-label="Earlier" icon={CaretLeftIcon} onClick={() => setFrom(addDays(from, -Math.ceil(days / 2)))} />
                            <Field label="From">
                                <Input type="date" value={toDateInput(from)} onChange={(e) => e.target.value && setFrom(startOfDay(new Date(e.target.value)))} className="w-40" />
                            </Field>
                            <Button size="icon" aria-label="Later" icon={CaretRightIcon} onClick={() => setFrom(addDays(from, Math.ceil(days / 2)))} />
                            <Button variant="ghost" onClick={() => setFrom(startOfDay())}>Today</Button>
                        </div>
                        <Field label="Show">
                            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} options={[[7, "Week"], [14, "2 weeks"], [30, "Month"]]} className="w-32" />
                        </Field>
                        <Field label="Branch">
                            <Select value={filters.branch} onChange={set("branch")} placeholder="All branches" options={(branches.data ?? []).map((b) => [b.id, b.name])} className="w-40" />
                        </Field>
                        <Field label="Category">
                            <Select value={filters.category} onChange={set("category")} placeholder="All categories" options={(categories.data ?? []).map((c) => [c.id, c.name])} className="w-40" />
                        </Field>
                        <Field label="Status">
                            <Select value={filters.status} onChange={set("status")} placeholder="Any status" options={Object.entries(VEHICLE_STATUS_META).map(([k, m]) => [k, m.label])} className="w-40" />
                        </Field>
                        <Field label="Plate or model">
                            <Input value={filters.q} onChange={set("q")} placeholder="RAD 214 B" className="w-40" />
                        </Field>
                    </Toolbar>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                        <Legend />
                        {conflictCount > 0 && (
                            <Badge tone="danger" icon={WarningIcon}>
                                {conflictCount} bookings in conflict
                            </Badge>
                        )}
                    </div>
                    {(!can("booking.view") || !can("contract.view") || !can("maintenance.view")) && (
                        <Notice tone="info" className="m-4 mb-0">
                            Showing only schedules your account has permission to view ({[can("booking.view") && "bookings", can("contract.view") && "active rentals", can("maintenance.view") && "maintenance"].filter(Boolean).join(", ") || "none"}).
                        </Notice>
                    )}
                    {vehicles.isLoading || loading ? (
                        <Spinner label="Loading the board" />
                    ) : vehicles.isError || error ? (
                        <ErrorState error={vehicles.error || error} onRetry={vehicles.refetch} />
                    ) : list.length === 0 ? (
                        <EmptyState title="No vehicles to show" description="Register vehicles in Fleet, or clear the filters." />
                    ) : (
                        <Board
                            from={from}
                            days={days}
                            vehicles={list}
                            blocks={blocks}
                            conflicts={conflicts}
                            categories={categoryById}
                            customers={customerById}
                            onBook={book}
                            canBook={canBook}
                        />
                    )}
                </Card>
            )}

            {tab === "search" && (
                <Card padded={false}>
                    <FreeSearch categories={categories.data ?? []} branches={branches.data ?? []} onBook={book} canBook={canBook} />
                </Card>
            )}

            {tab === "capacity" && (
                <Card padded={false}>
                    <Toolbar>
                        <Field label="From">
                            <Input type="date" value={toDateInput(from)} onChange={(e) => e.target.value && setFrom(startOfDay(new Date(e.target.value)))} className="w-40" />
                        </Field>
                        <Field label="Show">
                            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} options={[[7, "Week"], [14, "2 weeks"], [30, "Month"]]} className="w-32" />
                        </Field>
                        <Field label="Branch">
                            <Select value={filters.branch} onChange={set("branch")} placeholder="All branches" options={(branches.data ?? []).map((b) => [b.id, b.name])} className="w-44" />
                        </Field>
                    </Toolbar>
                    <CapacityTable from={from} days={days} branchId={filters.branch} />
                </Card>
            )}
        </>
    );
}
