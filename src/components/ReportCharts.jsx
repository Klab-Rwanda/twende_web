import { useMemo, useState } from "react";
import { money, number } from "../lib/format.js";
import { Card, CardHeader } from "./ui/Display.jsx";


export function PrintReportHeader({ companyName, title, subtitle, period }) {
    return (
        <div className="hidden print:flex items-end justify-between border-b-2 border-[#0F1B33] pb-4 mb-6">
            <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#D97706]">
                    {companyName || "Twende"} · Management Report
                </p>
                <h1 className="text-2xl font-extrabold text-[#0F1B33] mt-1">{title}</h1>
                {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
            </div>
            <div className="text-right text-xs text-[#475569]">
                {period && <p className="font-semibold text-[#0F1B33]">Period: {period}</p>}
                <p>Generated {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
            </div>
        </div>
    );
}


export function ProfitabilityCharts({ rows, currency }) {
    if (!rows || rows.length === 0) return null;

    const topContribution = [...rows]
        .sort((a, b) => Math.abs(b.vehicle_contribution) - Math.abs(a.vehicle_contribution))
        .slice(0, 8);
    const maxAbs = Math.max(1, ...topContribution.map((r) => Math.abs(r.vehicle_contribution)));

    const topRevCost = [...rows]
        .sort((a, b) => b.rental_revenue - a.rental_revenue)
        .slice(0, 6);
    const maxRevCost = Math.max(
        1,
        ...topRevCost.map((r) =>
            Math.max(
                r.rental_revenue,
                r.discounts + r.maintenance_cost + r.fuel_cost + r.insurance_cost + r.depreciation + r.unrecovered_damage_cost
            )
        )
    );

    const costTotals = [
        { label: "Maintenance", value: rows.reduce((s, r) => s + r.maintenance_cost, 0), color: "#F59E0B" },
        { label: "Fuel & trips", value: rows.reduce((s, r) => s + r.fuel_cost, 0), color: "#3B82F6" },
        { label: "Insurance", value: rows.reduce((s, r) => s + r.insurance_cost, 0), color: "#8B5CF6" },
        { label: "Depreciation", value: rows.reduce((s, r) => s + r.depreciation, 0), color: "#64748B" },
        { label: "Unrecovered damage", value: rows.reduce((s, r) => s + r.unrecovered_damage_cost, 0), color: "#EF4444" },
        { label: "Discounts", value: rows.reduce((s, r) => s + r.discounts, 0), color: "#10B981" },
    ].filter((c) => c.value > 0);
    const totalCostAll = costTotals.reduce((s, c) => s + c.value, 0);

    return (
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <Card className="print-avoid-break">
                <CardHeader
                    title="Contribution by vehicle"
                    description="Top vehicles by net financial impact (green = profit, red = loss)."
                />
                <div className="flex flex-col gap-3">
                    {topContribution.map((r) => {
                        const pos = r.vehicle_contribution >= 0;
                        const pctWidth = Math.max(4, (Math.abs(r.vehicle_contribution) / maxAbs) * 100);
                        return (
                            <div key={r.vehicle_id} className="grid grid-cols-[110px_minmax(0,1fr)_110px] items-center gap-3 text-xs">
                                <span className="truncate font-mono font-semibold text-ink" title={`${r.plate_number} ${r.make} ${r.model}`}>
                                    {r.plate_number}
                                </span>
                                <div className="h-5 w-full overflow-hidden rounded-md bg-sunken">
                                    <svg width="100%" height="20" className="block">
                                        <rect
                                            x="0"
                                            y="2"
                                            width={`${pctWidth}%`}
                                            height="16"
                                            rx="4"
                                            fill={pos ? "#10B981" : "#EF4444"}
                                        />
                                    </svg>
                                </div>
                                <span className={`text-right font-semibold tabular ${pos ? "text-green" : "text-danger"}`}>
                                    {money(r.vehicle_contribution, currency)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </Card>

            <Card className="print-avoid-break">
                <CardHeader
                    title="Revenue vs. recorded costs"
                    description="Comparing rental revenue against direct costs per vehicle."
                />
                <div className="mb-3 flex items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm bg-[#0F1B33] dark:bg-[#3B82F6]" /> Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm bg-[#F59E0B]" /> Costs
                    </span>
                </div>
                <div className="flex flex-col gap-3">
                    {topRevCost.map((r) => {
                        const cost =
                            r.discounts +
                            r.maintenance_cost +
                            r.fuel_cost +
                            r.insurance_cost +
                            r.depreciation +
                            r.unrecovered_damage_cost;
                        const revW = Math.max(2, (r.rental_revenue / maxRevCost) * 100);
                        const costW = Math.max(2, (cost / maxRevCost) * 100);
                        return (
                            <div key={r.vehicle_id} className="grid grid-cols-[110px_minmax(0,1fr)_90px] items-center gap-3 text-xs">
                                <span className="truncate font-mono font-semibold text-ink">{r.plate_number}</span>
                                <div className="flex flex-col gap-1">
                                    <svg width="100%" height="10" className="block">
                                        <rect x="0" y="0" width={`${revW}%`} height="10" rx="3" fill="#2563EB" />
                                    </svg>
                                    <svg width="100%" height="10" className="block">
                                        <rect x="0" y="0" width={`${costW}%`} height="10" rx="3" fill="#F59E0B" />
                                    </svg>
                                </div>
                                <div className="text-right tabular">
                                    <div className="font-semibold text-ink">{money(r.rental_revenue, currency)}</div>
                                    <div className="text-muted">{money(cost, currency)}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Card>

            {totalCostAll > 0 && (
                <Card className="lg:col-span-2 print-avoid-break">
                    <CardHeader
                        title="Fleet cost breakdown"
                        description={`Total recorded costs & discounts: ${money(totalCostAll, currency)}`}
                    />
                    <div className="h-5 w-full overflow-hidden rounded-full bg-sunken flex">
                        <svg width="100%" height="20" className="block">
                            {costTotals.reduce(
                                (acc, c) => {
                                    const w = (c.value / totalCostAll) * 100;
                                    acc.els.push(
                                        <rect
                                            key={c.label}
                                            x={`${acc.x}%`}
                                            y="0"
                                            width={`${w}%`}
                                            height="20"
                                            fill={c.color}
                                        />
                                    );
                                    acc.x += w;
                                    return acc;
                                },
                                { x: 0, els: [] }
                            ).els}
                        </svg>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                        {costTotals.map((c) => (
                            <span key={c.label} className="inline-flex items-center gap-2">
                                <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                                <span className="text-muted">{c.label}:</span>
                                <span className="font-semibold text-ink tabular">{money(c.value, currency)}</span>
                            </span>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
}


export function CatalogueReportChart({ report }) {
    const numericCols = useMemo(() => {
        const cols = report?.columns ?? [];
        const rws = report?.rows ?? [];
        return cols
            .map((col, idx) => ({
                idx,
                col,
                hasNumbers: rws.some((r) => typeof r[idx] === "number" && !Number.isNaN(r[idx])),
            }))
            .filter((c) => c.hasNumbers);
    }, [report]);

    const columns = report?.columns ?? [];
    const rows = report?.rows ?? [];

    const [selectedIdx, setSelectedIdx] = useState(null);
    if (!rows.length || !numericCols.length) return null;

    const metricIdx = numericCols.some((c) => c.idx === selectedIdx) ? selectedIdx : numericCols[0].idx;
    const labelIdx = columns.findIndex((_, idx) => idx !== metricIdx && typeof rows[0]?.[idx] === "string");
    const safeLabelIdx = labelIdx >= 0 ? labelIdx : 0;

    const chartRows = [...rows]
        .filter((r) => typeof r[metricIdx] === "number")
        .sort((a, b) => Math.abs(b[metricIdx]) - Math.abs(a[metricIdx]))
        .slice(0, 10);

    if (!chartRows.length) return null;

    const values = rows.map((r) => Number(r[metricIdx]) || 0);
    const total = values.reduce((s, v) => s + v, 0);
    const avg = values.length ? total / values.length : 0;
    const peak = Math.max(...values);
    const maxAbs = Math.max(1, ...chartRows.map((r) => Math.abs(Number(r[metricIdx]) || 0)));

    return (
        <div className="border-b border-line p-4 md:p-6 print-avoid-break">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="grid grid-cols-3 gap-4 sm:gap-8">
                    <div>
                        <p className="text-xs text-muted">Records</p>
                        <p className="text-base font-bold text-ink tabular">{rows.length}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted">Total ({columns[metricIdx]})</p>
                        <p className="text-base font-bold text-ink tabular">{number(total, Number.isInteger(total) ? 0 : 1)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted">Average · Peak</p>
                        <p className="text-base font-bold text-ink tabular">
                            {number(avg, 1)} · {number(peak, Number.isInteger(peak) ? 0 : 1)}
                        </p>
                    </div>
                </div>
                {numericCols.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                        {numericCols.map((c) => (
                            <button
                                key={c.idx}
                                type="button"
                                onClick={() => setSelectedIdx(c.idx)}
                                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                    c.idx === metricIdx
                                        ? "bg-navy text-ink-inverse"
                                        : "bg-sunken text-muted hover:text-ink"
                                }`}
                            >
                                {c.col}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2.5">
                {chartRows.map((r, i) => {
                    const val = Number(r[metricIdx]) || 0;
                    const w = Math.max(3, (Math.abs(val) / maxAbs) * 100);
                    const lbl = String(r[safeLabelIdx] ?? `Row ${i + 1}`);
                    return (
                        <div key={`${lbl}-${i}`} className="grid grid-cols-[140px_minmax(0,1fr)_90px] items-center gap-3 text-xs">
                            <span className="truncate font-medium text-ink" title={lbl}>{lbl}</span>
                            <div className="h-4 w-full overflow-hidden rounded bg-sunken">
                                <svg width="100%" height="16" className="block">
                                    <rect
                                        x="0"
                                        y="1"
                                        width={`${w}%`}
                                        height="14"
                                        rx="3"
                                        fill={val < 0 ? "#EF4444" : i === 0 ? "#F59E0B" : "#1E3A8A"}
                                    />
                                </svg>
                            </div>
                            <span className="text-right font-semibold text-ink tabular">
                                {number(val, Number.isInteger(val) ? 0 : 1)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
