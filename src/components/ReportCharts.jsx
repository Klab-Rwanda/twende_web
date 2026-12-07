import { useMemo, useState } from "react";
import { money, number } from "../lib/format.js";
import { Card, CardHeader } from "./ui/Display.jsx";


export function PrintReportHeader({ companyName, title, subtitle, period }) {
    return (
        <div className="hidden print:flex items-end justify-between border-b-2 border-ink pb-4 mb-6">
            <div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-text">
                    {companyName || "Twende"} · Management Report
                </p>
                <h1 className="text-2xl font-extrabold text-ink mt-1">{title}</h1>
                {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
            </div>
            <div className="text-right text-xs text-muted">
                {period && <p className="font-semibold text-ink">Period: {period}</p>}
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
        { label: "Maintenance", value: rows.reduce((s, r) => s + r.maintenance_cost, 0), color: "var(--brand-amber)" },
        { label: "Fuel & trips", value: rows.reduce((s, r) => s + r.fuel_cost, 0), color: "var(--accent-blue)" },
        { label: "Insurance", value: rows.reduce((s, r) => s + r.insurance_cost, 0), color: "var(--accent-violet)" },
        { label: "Depreciation", value: rows.reduce((s, r) => s + r.depreciation, 0), color: "var(--text-muted)" },
        { label: "Unrecovered damage", value: rows.reduce((s, r) => s + r.unrecovered_damage_cost, 0), color: "var(--danger)" },
        { label: "Discounts", value: rows.reduce((s, r) => s + r.discounts, 0), color: "var(--accent-green)" },
    ].filter((c) => c.value > 0);
    const totalCostAll = costTotals.reduce((s, c) => s + c.value, 0);
    const hasMixedContribution =
        topContribution.some((r) => r.vehicle_contribution > 0) &&
        topContribution.some((r) => r.vehicle_contribution < 0);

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
                        const halfW = Math.max(2, (Math.abs(r.vehicle_contribution) / maxAbs) * 50);
                        const fullW = Math.max(4, (Math.abs(r.vehicle_contribution) / maxAbs) * 100);
                        return (
                            <div key={r.vehicle_id} className="grid grid-cols-[84px_minmax(0,1fr)_88px] items-center gap-2 text-xs sm:grid-cols-[110px_minmax(0,1fr)_110px] sm:gap-3">
                                <span className="truncate font-mono font-semibold text-ink" title={`${r.plate_number} ${r.make} ${r.model}`}>
                                    {r.plate_number}
                                </span>
                                <div className="h-5 w-full overflow-hidden rounded-md bg-sunken">
                                    <svg width="100%" height="20" className="block">
                                        {hasMixedContribution && (
                                            <line x1="50%" y1="0" x2="50%" y2="20" stroke="var(--border-strong)" strokeWidth="1" strokeOpacity="0.6" />
                                        )}
                                        <rect
                                            x={hasMixedContribution ? (pos ? "50%" : `${50 - halfW}%`) : "0"}
                                            y="2"
                                            width={hasMixedContribution ? `${halfW}%` : `${fullW}%`}
                                            height="16"
                                            rx="3"
                                            fill={pos ? "var(--accent-green)" : "var(--danger)"}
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
                        <span className="size-2.5 rounded-sm bg-blue" /> Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm bg-amber" /> Costs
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
                            <div key={r.vehicle_id} className="grid grid-cols-[84px_minmax(0,1fr)_82px] items-center gap-2 text-xs sm:grid-cols-[110px_minmax(0,1fr)_90px] sm:gap-3">
                                <span className="truncate font-mono font-semibold text-ink">{r.plate_number}</span>
                                <div className="flex flex-col gap-1">
                                    <svg width="100%" height="10" className="block">
                                        <rect x="0" y="0" width={`${revW}%`} height="10" rx="3" fill="var(--accent-blue)" />
                                    </svg>
                                    <svg width="100%" height="10" className="block">
                                        <rect x="0" y="0" width={`${costW}%`} height="10" rx="3" fill="var(--brand-amber)" />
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
    const labelIdx = columns.findIndex(
        (_, idx) => idx !== metricIdx && rows.some((r) => typeof r[idx] === "string" && r[idx].trim() !== "")
    );
    const safeLabelIdx = labelIdx >= 0 ? labelIdx : 0;

    const chartRows = [...rows]
        .filter((r) => typeof r[metricIdx] === "number")
        .sort((a, b) => Math.abs(b[metricIdx]) - Math.abs(a[metricIdx]))
        .slice(0, 10);

    if (!chartRows.length) return null;

    const values = rows.filter((r) => typeof r[metricIdx] === "number" && !Number.isNaN(r[metricIdx])).map((r) => r[metricIdx]);
    const nonAdditive = /pct|%|rate|ratio|avg|average|mean|year|age|score|price|utilization|margin/i.test(columns[metricIdx] ?? "");
    const total = values.reduce((s, v) => s + v, 0);
    const avg = values.length ? total / values.length : 0;
    const minVal = values.length ? Math.min(...values) : 0;
    const peak = values.length ? Math.max(...values) : 0;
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
                        <p className="text-xs text-muted">{nonAdditive ? `Low (${columns[metricIdx]})` : `Total (${columns[metricIdx]})`}</p>
                        <p className="text-base font-bold text-ink tabular">
                            {nonAdditive ? number(minVal, Number.isInteger(minVal) ? 0 : 1) : number(total, Number.isInteger(total) ? 0 : 1)}
                        </p>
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
                                        ? "bg-navy text-white dark:bg-amber dark:text-on-amber"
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
                        <div key={`${i}-${lbl}`} className="grid grid-cols-[96px_minmax(0,1fr)_72px] items-center gap-2 text-xs sm:grid-cols-[140px_minmax(0,1fr)_90px] sm:gap-3">
                            <span className="truncate font-medium text-ink" title={lbl}>{lbl}</span>
                            <div className="h-4 w-full overflow-hidden rounded bg-sunken">
                                <svg width="100%" height="16" className="block">
                                    <rect
                                        x="0"
                                        y="1"
                                        width={`${w}%`}
                                        height="14"
                                        rx="3"
                                        fill={val < 0 ? "var(--danger)" : i === 0 ? "var(--brand-amber)" : "var(--accent-blue)"}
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
