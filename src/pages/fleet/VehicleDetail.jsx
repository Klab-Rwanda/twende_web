import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
    ArrowLeftIcon,
    ArrowsClockwiseIcon,
    CalendarPlusIcon,
    ClipboardTextIcon,
    FileTextIcon,
    KeyIcon,
    PencilSimpleIcon,
    PlusIcon,
    TrashIcon,
    WarningIcon,
    WrenchIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { EquipmentCard, TransferCard } from "./VehicleExtras.jsx";
import {
    useApiMutation,
    useBookings,
    useBranches,
    useCategories,
    useContracts,
    useDamages,
    useIncidents,
    useLookup,
    useProfitability,
    useVehicle,
    useVehicleDocuments,
    useWorkOrders,
} from "../../hooks/queries.js";
import { createDocument, deleteDocument, overrideStatus, updateDocument } from "../../api/fleet.js";
import { maintenanceSummary } from "../../api/operations.js";
import { fmtDate, label, pct, relativeDays, toDateInput } from "../../lib/format.js";
import { DOCUMENT_TYPE, VEHICLE_STATUS } from "../../lib/enums.js";
import { VEHICLE_STATUS_META } from "../../lib/status.js";
import { compact, documentSchema, statusOverrideSchema } from "../../validations/schemas.js";
import { Badge, Card, CardHeader, DescriptionList, Mono, Money, PageHeader, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Spinner } from "../../components/ui/Feedback.jsx";
import { FileUpload } from "../../components/Capture.jsx";

function DocumentModal({ vehicleId, doc, open, onClose }) {
    const [file, setFile] = useState(doc?.file_url ?? null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(documentSchema),
        defaultValues: doc
            ? { ...doc, issue_date: doc.issue_date ?? "", notes: doc.notes ?? "", file_url: doc.file_url ?? "" }
            : { document_type: "INSURANCE", document_number: "", issue_date: "", expiry_date: "", is_critical: true, notes: "" },
    });
    const save = useApiMutation(
        (d, tenantId) => {
            const body = compact({ ...d, file_url: file ?? undefined });
            return doc ? updateDocument(tenantId, doc.id, body) : createDocument(tenantId, vehicleId, body);
        },
        { success: "Document saved", invalidate: ["documents", "expiring-documents", "dashboard"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={doc ? "Edit document" : "Add document"}
            description="Expiring documents raise alerts at 30, 14 and 7 days."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save document</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Type" options={DOCUMENT_TYPE} {...register("document_type")} />
                    <TextField label="Number" required className="[&_input]:font-mono" {...register("document_number")} error={errors.document_number} />
                    <TextField label="Issued" type="date" {...register("issue_date")} />
                    <TextField label="Expires" type="date" required {...register("expiry_date")} error={errors.expiry_date} />
                </FormGrid>
                <Checkbox label="Critical" description="The vehicle can't be rented while this document is expired (BR-03)." {...register("is_critical")} />
                <TextareaField label="Notes" rows={2} {...register("notes")} />
                <div>
                    <p className="mb-1.5 text-sm font-semibold text-ink">Scan or PDF</p>
                    <FileUpload value={file} onChange={setFile} />
                </div>
            </div>
        </Modal>
    );
}

function StatusModal({ vehicle, open, onClose }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(statusOverrideSchema), defaultValues: { new_status: "", reason: "" } });
    const save = useApiMutation((d, tenantId) => overrideStatus(tenantId, vehicle.id, d), {
        success: "Status changed and logged",
        invalidate: ["vehicle", "vehicles", "dashboard"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title="Change status manually"
            description="Status normally follows bookings, handovers and returns. Manual changes need a reason and are logged (BR-11)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Change status</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <SelectField
                    label="New status"
                    placeholder="Choose status"
                    options={VEHICLE_STATUS.filter((s) => s !== vehicle.status).map((s) => [s, VEHICLE_STATUS_META[s].label])}
                    {...register("new_status")}
                    error={errors.new_status}
                />
                <TextareaField label="Reason" required rows={3} {...register("reason")} error={errors.reason} />
            </div>
        </Modal>
    );
}


function History({ vehicleId }) {
    const { can } = useAuth();
    const bookings = useBookings({}, { enabled: can("booking.view") });
    const contracts = useContracts({}, { enabled: can("contract.view") });
    const orders = useWorkOrders({ vehicle_id: vehicleId }, { enabled: can("maintenance.view") });
    const damages = useDamages({ vehicle_id: vehicleId }, { enabled: can("damage.view") });
    const incidents = useIncidents({ vehicle_id: vehicleId }, { enabled: can("damage.view") });
    const events = useMemo(() => {
        const e = [];
        (bookings.data ?? []).filter((b) => b.vehicle_id === vehicleId).forEach((b) => e.push({ date: b.start_datetime, icon: ClipboardTextIcon, text: `Booking ${b.booking_number}`, meta: label(b.status), to: `/bookings/${b.id}` }));
        (contracts.data ?? []).filter((c) => c.vehicle_id === vehicleId).forEach((c) => e.push({ date: c.start_datetime, icon: KeyIcon, text: `Rental ${c.contract_number}`, meta: label(c.status), to: `/rentals/${c.id}` }));
        (orders.data ?? []).forEach((o) => e.push({ date: o.start_date, icon: WrenchIcon, text: `${label(o.order_type)} work order at ${o.garage_name}`, meta: label(o.status), to: "/maintenance" }));
        (damages.data ?? []).forEach((d) => e.push({ date: d.discovery_date, icon: WarningIcon, text: `${label(d.damage_type)} · ${d.location_on_vehicle}`, meta: label(d.status), to: "/damage" }));
        (incidents.data ?? []).forEach((i) => e.push({ date: i.incident_date, icon: WarningIcon, text: `${label(i.incident_type)} · ${i.location}`, meta: label(i.status), to: "/damage" }));
        return e.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [bookings.data, contracts.data, orders.data, damages.data, incidents.data, vehicleId]);
    const loading = [bookings, contracts, orders, damages, incidents].some((q) => q.isLoading);
    if (loading) return <Spinner />;
    if (!events.length) return <EmptyState title="No history yet" className="py-8" />;
    return (
        <ol className="relative ml-3 border-l-2 border-line">
            {events.slice(0, 40).map((ev, i) => (
                <li key={i} className="relative pb-5 pl-6 last:pb-0">
                    <span className="absolute -left-[13px] inline-flex size-6 items-center justify-center rounded-full border-2 border-line bg-surface">
                        <ev.icon className="size-3.5 text-muted" />
                    </span>
                    <Link to={ev.to} className="block hover:underline">
                        <p className="text-sm font-semibold text-ink">{ev.text}</p>
                    </Link>
                    <p className="text-xs text-muted">{fmtDate(ev.date)} · {ev.meta}</p>
                </li>
            ))}
        </ol>
    );
}


function ProfitCard({ vehicleId }) {
    const start = `${new Date().getFullYear()}-01-01`;
    const params = { start_date: start, end_date: toDateInput(new Date()) };
    const report = useProfitability(params);
    const row = report.data?.vehicles?.find((v) => v.vehicle_id === vehicleId);
    return (
        <Card tone="navy">
            <CardHeader title="Profit this year" description="Management information from recorded costs." />
            {report.isLoading ? (
                <Spinner />
            ) : report.isError ? (
                <ErrorState error={report.error} onRetry={report.refetch} />
            ) : !row ? (
                <p className="text-sm text-muted">No revenue or costs recorded this year.</p>
            ) : (
                <>
                    <p className={`t-kpi ${row.vehicle_contribution < 0 ? "text-danger" : "text-green"}`}>
                        <Money value={row.vehicle_contribution} />
                    </p>
                    <dl className="mt-4 flex flex-col gap-1.5 text-sm">
                        {[
                            ["Rental revenue", row.rental_revenue],
                            ["Discounts", -row.discounts],
                            ["Maintenance", -row.maintenance_cost],
                            ["Fuel and trip costs", -row.fuel_cost],
                            ["Insurance", -row.insurance_cost],
                            ["Depreciation", -row.depreciation],
                            ["Unrecovered damage", -row.unrecovered_damage_cost],
                        ].map(([k, v]) => (
                            <div key={k} className="flex justify-between">
                                <dt className="text-muted">{k}</dt>
                                <dd className="tabular text-ink"><Money value={v} /></dd>
                            </div>
                        ))}
                    </dl>
                    <div className="mt-3 flex justify-between border-t border-line pt-3 text-sm">
                        <span className="text-muted">Utilization</span>
                        <span className="font-semibold tabular text-ink">{pct(row.utilization_pct, 1)}</span>
                    </div>
                </>
            )}
        </Card>
    );
}

export default function VehicleDetail() {
    const { id } = useParams();
    const { can } = useAuth();
    const [modal, setModal] = useState(null);
    const vehicle = useVehicle(id);
    const documents = useVehicleDocuments(id);
    const categories = useCategories();
    const branches = useBranches();
    const categoryById = useLookup(categories.data);
    const branchById = useLookup(branches.data);
    const summary = useQuery({ queryKey: ["maintenance-summary", id], queryFn: () => maintenanceSummary(id), enabled: can("maintenance.view") });
    const remove = useApiMutation((docId, tenantId) => deleteDocument(tenantId, docId), {
        success: "Document deleted",
        invalidate: ["documents", "expiring-documents"],
        onSuccess: () => setModal(null),
    });

    if (vehicle.isLoading) return <Spinner />;
    if (vehicle.isError) return <ErrorState error={vehicle.error} onRetry={vehicle.refetch} />;
    const v = vehicle.data;
    const cat = categoryById.get(v.category_id);

    return (
        <>
            <Link to="/fleet" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Fleet
            </Link>
            <PageHeader
                overline={cat?.name ?? "Vehicle"}
                title={`${v.make} ${v.model}`}
                actions={
                    <>
                        {can("vehicle.status_override") && <Button icon={ArrowsClockwiseIcon} onClick={() => setModal("status")}>Change status</Button>}
                        {can("vehicle.update") && <ButtonLink to={`/fleet/${id}/edit`} icon={PencilSimpleIcon}>Edit</ButtonLink>}
                        {can("booking.create") && v.status === "AVAILABLE" && (
                            <ButtonLink to={`/bookings/new?vehicle=${v.id}&category=${v.category_id}`} variant="primary" icon={CalendarPlusIcon}>Book this vehicle</ButtonLink>
                        )}
                    </>
                }
            >
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Plate className="!text-base">{v.plate_number}</Plate>
                    <StatusBadge kind="vehicle" value={v.status} />
                    {v.status_reason && <span className="text-sm text-muted">{v.status_reason}</span>}
                </div>
            </PageHeader>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Details" />
                        <DescriptionList
                            cols={3}
                            items={[
                                ["Year", v.year],
                                ["Colour", v.color],
                                ["VIN / chassis", v.vin && <Mono>{v.vin}</Mono>],
                                ["Category", cat?.name],
                                ["Body", cat && label(cat.body_type)],
                                ["Transmission", cat && label(cat.transmission)],
                                ["Fuel type", cat && label(cat.fuel_type)],
                                [cat?.vehicle_class === "TRUCK" ? "Payload" : "Seats", cat?.vehicle_class === "TRUCK" ? (cat.payload_capacity_tonnes ? `${cat.payload_capacity_tonnes} t` : "—") : cat?.seats],
                                ["Home branch", branchById.get(v.branch_id)?.name],
                                ["Mileage", `${Number(v.current_mileage).toLocaleString()} km`],
                                ["Fuel now", `${Math.round(v.current_fuel_level_pct)}% of ${v.fuel_tank_capacity_l} L`],
                                ["Ownership", label(v.ownership_type)],
                                ["Purchase cost", v.purchase_cost ? <Money value={v.purchase_cost} /> : "—"],
                                ["Depreciation", v.annual_depreciation_rate ? `${v.annual_depreciation_rate}% a year` : "—"],
                                ["Maintenance to date", summary.data ? <Money value={summary.data.total_maintenance_cost} /> : "—"],
                            ]}
                        />
                    </Card>

                    <Card padded={false} id="documents" className="scroll-mt-24 transition-shadow">
                        <div className="px-4 pt-4 md:px-6 md:pt-5">
                            <CardHeader
                                title="Documents"
                                description="Insurance, registration, inspection and permits (FLT-05)."
                                actions={can("vehicle.update") && <Button size="sm" icon={PlusIcon} onClick={() => setModal({ doc: null })}>Add document</Button>}
                            />
                        </div>
                        <DataTable
                            query={documents}
                            empty={<EmptyState icon={FileTextIcon} title="No documents recorded" className="py-8" />}
                            columns={[
                                { key: "type", header: "Type", cell: (d) => label(d.document_type) },
                                { key: "no", header: "Number", cell: (d) => <Mono>{d.document_number}</Mono> },
                                {
                                    key: "exp",
                                    header: "Expires",
                                    cell: (d) => {
                                        const days = Math.round((new Date(d.expiry_date) - new Date()) / 86400000);
                                        return (
                                            <span className="flex items-center gap-2">
                                                {fmtDate(d.expiry_date)}
                                                {days < 0 ? <Badge tone="danger">Expired</Badge> : days <= 30 ? <Badge tone="warning">{relativeDays(d.expiry_date)}</Badge> : null}
                                            </span>
                                        );
                                    },
                                },
                                { key: "crit", header: "Critical", cell: (d) => (d.is_critical ? "Yes" : "No"), hideOnMobile: true },
                                { key: "file", header: "File", cell: (d) => (d.file_url ? <a href={d.file_url} target="_blank" rel="noreferrer" className="text-link underline">Open</a> : "—"), hideOnMobile: true },
                                {
                                    key: "act",
                                    header: "",
                                    align: "right",
                                    cell: (d) =>
                                        can("vehicle.update") && (
                                            <span className="inline-flex">
                                                <IconButton label="Edit document" icon={PencilSimpleIcon} onClick={() => setModal({ doc: d })} />
                                                <IconButton label="Delete document" icon={TrashIcon} onClick={() => setModal({ remove: d })} />
                                            </span>
                                        ),
                                },
                            ]}
                        />
                    </Card>

                    <Card>
                        <CardHeader title="History" description="Bookings, rentals, maintenance, damage and incidents." />
                        <History vehicleId={id} />
                    </Card>
                </div>
                <div className="flex flex-col gap-6">
                    {can("report.view") && <ProfitCard vehicleId={id} />}
                    <TransferCard vehicle={v} />
                    <EquipmentCard vehicle={v} />
                </div>
            </div>

            {typeof modal === "object" && modal !== null && "doc" in modal && <DocumentModal vehicleId={id} doc={modal.doc} open onClose={() => setModal(null)} />}
            <StatusModal vehicle={v} open={modal === "status"} onClose={() => setModal(null)} />
            <ConfirmDialog
                open={!!modal?.remove}
                onClose={() => setModal(null)}
                onConfirm={() => remove.mutate(modal.remove.id)}
                loading={remove.isPending}
                danger
                title="Delete this document?"
                confirmLabel="Delete"
            >
                {modal?.remove && `${label(modal.remove.document_type)} ${modal.remove.document_number} will be removed.`}
            </ConfirmDialog>
        </>
    );
}
