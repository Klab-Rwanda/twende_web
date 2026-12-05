import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CarProfileIcon, DownloadSimpleIcon, PlusIcon, TagIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useCategories, useLookup, useVehicles } from "../../hooks/queries.js";
import { importVehicles } from "../../api/fleet.js";
import { downloadCsv } from "../../lib/format.js";
import { VEHICLE_STATUS_META } from "../../lib/status.js";
import { Card, PageHeader, Plate, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { Field, Input, Select, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const SAMPLE_CSV = "plate_number,make,model,year,category,branch,vin,color,current_mileage\nRAD 901 X,Toyota,RAV4,2023,SUV,Kigali Main,JTMWFREV123456,Silver,12000";

function ImportVehiclesModal({ onClose }) {
    const { tenantId } = useAuth();
    const [csvText, setCsvText] = useState("");
    const [result, setResult] = useState(null);
    const run = useApiMutation(() => importVehicles(tenantId, csvText), {
        success: (r) => `Imported ${r.created} vehicle${r.created === 1 ? "" : "s"}${r.failed ? ` (${r.failed} failed)` : ""}`,
        invalidate: ["vehicles", "dashboard"],
        onSuccess: (r) => setResult(r),
    });

    const onFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCsvText(await file.text());
        setResult(null);
    };

    const downloadTemplate = () => {
        const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "twende-vehicles-template.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title="Bulk import vehicles (CSV)"
            description="Upload or paste CSV rows with plate_number, make, model, year, category and branch (FLT-08)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Close</Button>
                    <Button variant="primary" loading={run.isPending} disabled={!csvText.trim()} onClick={() => run.mutate()}>
                        Import vehicles
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <input type="file" accept=".csv,text/csv" onChange={onFile} className="text-sm text-muted" />
                    <Button size="sm" variant="secondary" icon={DownloadSimpleIcon} onClick={downloadTemplate}>
                        Sample CSV
                    </Button>
                </div>
                <TextareaField
                    label="CSV content"
                    rows={6}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={SAMPLE_CSV}
                />
                {result && (
                    <div className="flex flex-col gap-2">
                        <Notice tone={result.failed ? "warning" : "success"} title={`${result.created} created · ${result.failed} failed`} />
                        {result.errors?.length > 0 && (
                            <div className="max-h-44 overflow-auto rounded-lg border border-line text-xs">
                                <table className="w-full text-left">
                                    <thead className="bg-sunken text-muted">
                                        <tr><th className="px-3 py-1.5">Row</th><th className="px-3 py-1.5">Plate</th><th className="px-3 py-1.5">Error</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-line">
                                        {result.errors.map((err, i) => (
                                            <tr key={i}><td className="px-3 py-1.5">{err.row}</td><td className="px-3 py-1.5 font-mono">{err.plate}</td><td className="px-3 py-1.5 text-danger">{err.error}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
}

export default function Fleet() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState("ALL");
    const [importing, setImporting] = useState(false);
    const [filters, setFilters] = useState({ branch: "", category: "", q: "" });
    const vehicles = useVehicles();
    const categories = useCategories();
    const branches = useBranches();
    const categoryById = useLookup(categories.data);
    const branchById = useLookup(branches.data);

    const all = [...(vehicles.data ?? [])].sort((a, b) => a.plate_number.localeCompare(b.plate_number));
    const term = filters.q.trim().toLowerCase().replace(/\s/g, "");
    const rows = all
        .filter((v) => status === "ALL" || v.status === status)
        .filter((v) => !filters.branch || v.branch_id === filters.branch)
        .filter((v) => !filters.category || v.category_id === filters.category)
        .filter((v) => !term || `${v.plate_number}${v.make}${v.model}${v.vin ?? ""}`.toLowerCase().replace(/\s/g, "").includes(term));
    const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

    const exportCsv = (list = rows) =>
        downloadCsv(
            "twende-fleet.csv",
            [
                { header: "Plate", value: (v) => v.plate_number },
                { header: "VIN", value: (v) => v.vin },
                { header: "Make", value: (v) => v.make },
                { header: "Model", value: (v) => v.model },
                { header: "Year", value: (v) => v.year },
                { header: "Category", value: (v) => categoryById.get(v.category_id)?.name },
                { header: "Branch", value: (v) => branchById.get(v.branch_id)?.name },
                { header: "Mileage (km)", value: (v) => v.current_mileage },
                { header: "Status", value: (v) => VEHICLE_STATUS_META[v.status]?.label ?? v.status },
            ],
            list
        );

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Fleet"
                description="Every car and truck, its documents and its status."
                actions={
                    <>
                        <ButtonLink to="/fleet/categories" variant="ghost" icon={TagIcon}>Categories</ButtonLink>
                        {can("vehicle.create") && <Button icon={UploadSimpleIcon} onClick={() => setImporting(true)}>Import CSV</Button>}
                        <Button icon={DownloadSimpleIcon} onClick={() => exportCsv(rows)} disabled={!rows.length}>Export</Button>
                        {can("vehicle.create") && <ButtonLink to="/fleet/new" variant="primary" icon={PlusIcon}>Add vehicle</ButtonLink>}
                    </>
                }
            />
            <SummaryStrip
                loading={vehicles.isLoading}
                items={[
                    ["Vehicles", all.length],
                    ["Available", all.filter((v) => v.status === "AVAILABLE").length],
                    ["Out on rent", all.filter((v) => v.status === "RENTED").length],
                    ["In maintenance", all.filter((v) => v.status === "UNDER_MAINTENANCE").length],
                ]}
            />
            <Card padded={false}>
                <Tabs
                    className="px-2"
                    value={status}
                    onChange={setStatus}
                    tabs={[
                        ["ALL", "All", all.length],
                        ...Object.entries(VEHICLE_STATUS_META)
                            .map(([k, m]) => [k, m.label, all.filter((v) => v.status === k).length])
                            .filter(([, , n]) => n > 0),
                    ]}
                />
                <Toolbar>
                    <Field label="Search" className="w-full sm:w-64">
                        <Input value={filters.q} onChange={set("q")} placeholder="Plate, make, model or VIN" />
                    </Field>
                    <Field label="Branch">
                        <Select value={filters.branch} onChange={set("branch")} placeholder="All branches" options={(branches.data ?? []).map((b) => [b.id, b.name])} className="w-44" />
                    </Field>
                    <Field label="Category">
                        <Select value={filters.category} onChange={set("category")} placeholder="All categories" options={(categories.data ?? []).map((c) => [c.id, c.name])} className="w-44" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={vehicles}
                    rows={rows}
                    onRowClick={(v) => navigate(`/fleet/${v.id}`)}
                    bulkActions={(selected, clear) => (
                        <Button size="sm" variant="secondary" icon={DownloadSimpleIcon} onClick={() => { exportCsv(selected); clear(); }}>
                            Export {selected.length} CSV
                        </Button>
                    )}
                    empty={
                        <EmptyState
                            icon={CarProfileIcon}
                            title={all.length ? "No vehicles match" : "No vehicles yet"}
                            description={all.length ? "Clear the filters to see the whole fleet." : "Add categories first, then register your vehicles."}
                            action={!all.length && can("vehicle.create") && <ButtonLink to="/fleet/new" variant="secondary" icon={PlusIcon}>Add vehicle</ButtonLink>}
                        />
                    }
                    columns={[
                        { key: "plate", header: "Plate", cell: (v) => <Plate>{v.plate_number}</Plate> },
                        { key: "model", header: "Vehicle", cell: (v) => `${v.make} ${v.model} ${v.year}` },
                        { key: "cat", header: "Category", cell: (v) => categoryById.get(v.category_id)?.name ?? "—" },
                        { key: "branch", header: "Branch", cell: (v) => branchById.get(v.branch_id)?.name ?? "—", hideOnMobile: true },
                        { key: "km", header: "Mileage", align: "right", cell: (v) => `${Number(v.current_mileage).toLocaleString()} km`, hideOnMobile: true },
                        { key: "fuel", header: "Fuel", align: "right", cell: (v) => `${Math.round(v.current_fuel_level_pct)}%`, hideOnMobile: true },
                        { key: "st", header: "Status", cell: (v) => <StatusBadge kind="vehicle" value={v.status} /> },
                    ]}
                />
            </Card>
            {importing && <ImportVehiclesModal onClose={() => setImporting(false)} />}
        </>
    );
}
