import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChartBarIcon, DownloadSimpleIcon, PrinterIcon, TrendDownIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useProfitability } from "../../hooks/queries.js";
import { downloadCsv, pct, toDateInput } from "../../lib/format.js";
import { Card, Kpi, Money, PageHeader, Plate, Tabs } from "../../components/ui/Display.jsx";
import { PrintReportHeader, ProfitabilityCharts } from "../../components/ReportCharts.jsx";
import ReportCatalogue from "./ReportCatalogue.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, Input, Select } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const PRESETS = {
    month: () => {
        const d = new Date();
        return [new Date(d.getFullYear(), d.getMonth(), 1), d];
    },
    last_month: () => {
        const d = new Date();
        return [new Date(d.getFullYear(), d.getMonth() - 1, 1), new Date(d.getFullYear(), d.getMonth(), 0)];
    },
    quarter: () => {
        const d = new Date();
        return [new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1), d];
    },
    year: () => {
        const d = new Date();
        return [new Date(d.getFullYear(), 0, 1), d];
    },
};


function ContributionBar({ value, max }) {
    const width = max ? Math.min(100, (Math.abs(value) / max) * 100) : 0;
    return (
        <div className="flex items-center gap-2">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-sunken">
                <div className={`h-full rounded-full ${value < 0 ? "bg-danger" : "bg-green"}`} style={{ width: `${width}%` }} />
            </div>
        </div>
    );
}

function Profitability() {
    const { can, currency, tenant } = useAuth();
    const navigate = useNavigate();
    const [preset, setPreset] = useState("month");
    const [[from, to], setRange] = useState(() => PRESETS.month());
    const params = { start_date: toDateInput(from), end_date: toDateInput(to) };
    const report = useProfitability(params);
    const rows = [...(report.data?.vehicles ?? [])].sort((a, b) => a.vehicle_contribution - b.vehicle_contribution);
    const losing = rows.filter((r) => r.vehicle_contribution < 0);
    const revenue = rows.reduce((s, r) => s + r.rental_revenue, 0);
    const avgUtil = rows.length ? rows.reduce((s, r) => s + r.utilization_pct, 0) / rows.length : 0;
    const max = Math.max(1, ...rows.map((r) => Math.abs(r.vehicle_contribution)));

    const choose = (key) => {
        setPreset(key);
        if (PRESETS[key]) setRange(PRESETS[key]());
    };

    const exportCsv = () =>
        downloadCsv(
            `twende-profitability-${params.start_date}-${params.end_date}.csv`,
            [
                { header: "Plate", value: (r) => r.plate_number },
                { header: "Vehicle", value: (r) => `${r.make} ${r.model}` },
                { header: "Category", value: (r) => r.category_name },
                { header: "Rental revenue", value: (r) => r.rental_revenue },
                { header: "Discounts", value: (r) => r.discounts },
                { header: "Maintenance", value: (r) => r.maintenance_cost },
                { header: "Fuel and trip costs", value: (r) => r.fuel_cost },
                { header: "Insurance", value: (r) => r.insurance_cost },
                { header: "Depreciation", value: (r) => r.depreciation },
                { header: "Unrecovered damage", value: (r) => r.unrecovered_damage_cost },
                { header: "Contribution", value: (r) => r.vehicle_contribution },
                { header: "Utilization %", value: (r) => r.utilization_pct },
                { header: "RevPAV", value: (r) => r.rev_pav },
            ],
            rows
        );

    return (
        <>
            <PrintReportHeader
                companyName={tenant?.name}
                title="Vehicle Profitability Report"
                subtitle="Vehicle contribution after discounts, maintenance, fuel, insurance, depreciation and unrecovered damage."
                period={`${params.start_date} to ${params.end_date}`}
            />
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <p className="text-sm text-muted">Which vehicles make money, and which cost more than they earn. Management information based on recorded costs.</p>
                {can("report.export") && (
                    <div className="flex flex-wrap gap-2">
                        <Button icon={PrinterIcon} variant="secondary" onClick={() => window.print()} disabled={!rows.length}>Export PDF</Button>
                        <Button icon={DownloadSimpleIcon} onClick={exportCsv} disabled={!rows.length}>Export CSV</Button>
                    </div>
                )}
            </div>
            <Card padded={false} className="mb-6 print:hidden">
                <Toolbar className="border-b-0">
                    <Field label="Period">
                        <Select
                            value={preset}
                            onChange={(e) => choose(e.target.value)}
                            options={[["month", "This month"], ["last_month", "Last month"], ["quarter", "This quarter"], ["year", "This year"], ["custom", "Custom"]]}
                            className="w-40"
                        />
                    </Field>
                    <Field label="From">
                        <Input
                            type="date"
                            value={params.start_date}
                            onChange={(e) => {
                                if (!e.target.value) return;
                                const d = new Date(`${e.target.value}T00:00:00`);
                                if (Number.isNaN(d.getTime())) return;
                                setPreset("custom");
                                setRange([d, to]);
                            }}
                            className="w-40"
                        />
                    </Field>
                    <Field label="To">
                        <Input
                            type="date"
                            value={params.end_date}
                            onChange={(e) => {
                                if (!e.target.value) return;
                                const d = new Date(`${e.target.value}T00:00:00`);
                                if (Number.isNaN(d.getTime())) return;
                                setPreset("custom");
                                setRange([from, d]);
                            }}
                            className="w-40"
                        />
                    </Field>
                </Toolbar>
            </Card>

            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4 print-avoid-break">
                <Kpi featured label="Total contribution" value={<Money value={report.data?.total_contribution ?? 0} />} tone={(report.data?.total_contribution ?? 0) < 0 ? "danger" : "green"} icon={ChartBarIcon} />
                <Kpi label="Rental revenue" value={<Money value={revenue} />} />
                <Kpi label="Average utilization" value={pct(avgUtil, 1)} />
                <Kpi label="Vehicles losing money" value={losing.length} tone={losing.length ? "danger" : undefined} icon={TrendDownIcon} />
            </div>

            <ProfitabilityCharts rows={rows} currency={currency} />

            {losing.length > 0 && (
                <Notice tone="warning" className="mb-6" title={`${losing.length} vehicle${losing.length > 1 ? "s" : ""} cost more than they earned this period`}>
                    {losing.slice(0, 5).map((r) => r.plate_number).join(", ")}. Consider repricing, pushing them or selling.
                </Notice>
            )}

            <Card padded={false}>
                <DataTable
                    query={report}
                    rows={rows}
                    rowKey={(r) => r.vehicle_id}
                    onRowClick={(r) => navigate(`/fleet/${r.vehicle_id}`)}
                    empty={<EmptyState icon={ChartBarIcon} title="No data for this period" description="Revenue and costs appear once rentals and work orders are recorded." />}
                    columns={[
                        { key: "p", header: "Vehicle", cell: (r) => (<span className="flex items-center gap-2"><Plate>{r.plate_number}</Plate><span className="hidden text-muted xl:inline">{r.make} {r.model}</span></span>) },
                        { key: "c", header: "Category", cell: (r) => r.category_name, hideOnMobile: true },
                        { key: "rev", header: "Revenue", align: "right", cell: (r) => <Money value={r.rental_revenue} /> },
                        { key: "cost", header: "Costs", align: "right", cell: (r) => <Money value={r.discounts + r.maintenance_cost + r.fuel_cost + r.insurance_cost + r.depreciation + r.unrecovered_damage_cost} />, hideOnMobile: true },
                        { key: "con", header: "Contribution", align: "right", cell: (r) => <Money value={r.vehicle_contribution} strong className={r.vehicle_contribution < 0 ? "text-danger" : "text-green"} /> },
                        { key: "bar", header: "", cell: (r) => <ContributionBar value={r.vehicle_contribution} max={max} />, hideOnMobile: true },
                        { key: "u", header: "Utilization", align: "right", cell: (r) => pct(r.utilization_pct, 1) },
                        { key: "rp", header: "RevPAV", align: "right", cell: (r) => <Money value={r.rev_pav} />, hideOnMobile: true },
                    ]}
                />
            </Card>
        </>
    );
}

export default function Reports() {
    const [tab, setTab] = useState("catalogue");
    return (
        <>
            <div className="print:hidden">
                <PageHeader
                    overline="Money and insight"
                    title="Reports"
                    description="Fleet, revenue, bookings, finance, maintenance and driver reports for any period. Export to PDF or Excel CSV."
                />
                <Tabs className="mb-6" value={tab} onChange={setTab} tabs={[["catalogue", "All reports"], ["profitability", "Vehicle profitability"]]} />
            </div>
            {tab === "catalogue" ? <ReportCatalogue /> : <Profitability />}
        </>
    );
}
