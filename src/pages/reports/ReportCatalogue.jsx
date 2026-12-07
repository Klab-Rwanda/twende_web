import { useState } from "react";
import toast from "react-hot-toast";
import { ChartBarIcon, DownloadSimpleIcon, PrinterIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useReport, useReportCatalogue } from "../../hooks/queries.js";
import { addDays, number, toDateInput } from "../../lib/format.js";
import { apiError, openFile } from "../../lib/http.js";
import { Card } from "../../components/ui/Display.jsx";
import { CatalogueReportChart, PrintReportHeader } from "../../components/ReportCharts.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, Input, Select } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";


export default function ReportCatalogue() {
    const { can, tenant } = useAuth();
    const catalogue = useReportCatalogue();
    const [key, setKey] = useState(null);
    const [from, setFrom] = useState(toDateInput(addDays(new Date(), -30)));
    const [to, setTo] = useState(toDateInput(new Date()));
    const active = key ?? catalogue.data?.[0]?.key;
    const params = { date_from: from, date_to: to };
    const report = useReport(active, params);
    const [exporting, setExporting] = useState(false);

    const exportCsv = async () => {
        setExporting(true);
        try {
            await openFile(`/reports/run/${active}`, `${active}_${from}_${to}.csv`, { ...params, format: "csv" });
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setExporting(false);
        }
    };

    const columns = (report.data?.columns ?? []).map((name, i) => ({
        key: String(i),
        header: name,
        align: typeof report.data?.rows?.[0]?.[i] === "number" ? "right" : undefined,
        cell: (row) => (typeof row[i] === "number" ? number(row[i], Number.isInteger(row[i]) ? 0 : 1) : row[i] || "—"),
    }));

    return (
        <>
            <PrintReportHeader
                companyName={tenant?.name}
                title={report.data?.title ?? "Report"}
                subtitle={report.data?.description}
                period={`${from} to ${to}`}
            />
            <div className="grid gap-6 lg:grid-cols-[16rem_1fr] print:block">
                <Card padded={false} className="hidden h-fit lg:block print:hidden">
                    <ul className="flex flex-col p-2">
                        {(catalogue.data ?? []).map((r) => (
                            <li key={r.key}>
                                <button
                                    type="button"
                                    onClick={() => setKey(r.key)}
                                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${r.key === active ? "bg-sunken font-medium text-ink" : "text-muted hover:bg-sunken/60"}`}
                                >
                                    {r.title}
                                </button>
                            </li>
                        ))}
                    </ul>
                </Card>
                <Card padded={false}>
                    <Toolbar className="print:hidden">
                        <Field label="Report" className="w-full lg:hidden">
                            <Select
                                value={active ?? ""}
                                onChange={(e) => setKey(e.target.value)}
                                options={(catalogue.data ?? []).map((r) => [r.key, r.title])}
                            />
                        </Field>
                        <div className="mr-auto min-w-0">
                            <p className="font-medium text-ink">{report.data?.title ?? "Report"}</p>
                            <p className="text-sm text-muted">{report.data?.description}</p>
                        </div>
                        <Field label="From"><Input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="w-40" /></Field>
                        <Field label="To"><Input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} className="w-40" /></Field>
                        {can("report.export") && (
                            <div className="flex flex-wrap gap-2">
                                <Button icon={PrinterIcon} variant="secondary" onClick={() => window.print()} disabled={!active || !(report.data?.rows?.length)}>Export PDF</Button>
                                <Button icon={DownloadSimpleIcon} loading={exporting} onClick={exportCsv} disabled={!active}>Export CSV</Button>
                            </div>
                        )}
                    </Toolbar>
                    <CatalogueReportChart report={report.data} />
                    <DataTable
                        query={report}
                        rows={report.data?.rows ?? []}
                        rowKey={(row, idx) => `${idx}-${row.join("|")}`}
                        columns={columns}
                        empty={<EmptyState icon={ChartBarIcon} title="Nothing in this period" description="Try a longer date range." />}
                    />
                </Card>
            </div>
        </>
    );
}
