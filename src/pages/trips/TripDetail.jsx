import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowLeftIcon,
    CheckCircleIcon,
    MapPinIcon,
    PackageIcon,
    PlusIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCustomer, useDrivers, useLookup, useTrip, useVehicles } from "../../hooks/queries.js";
import { addProofOfDelivery, addTripCost, closeTrip } from "../../api/operations.js";
import { fmtDateTime, label, toIso, toLocalInput } from "../../lib/format.js";
import { TRIP_COST_TYPE } from "../../lib/enums.js";
import { compact, podSchema, tripCostSchema } from "../../validations/schemas.js";
import { Card, CardHeader, DescriptionList, Kpi, Money, Mono, PageHeader, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import { FileUpload, SignaturePad } from "../../components/Capture.jsx";
import { FuelGauge } from "../../components/Inspection.jsx";

function CostModal({ trip, open, onClose }) {
    const { currency } = useAuth();
    const [receipt, setReceipt] = useState(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(tripCostSchema), defaultValues: { cost_type: "FUEL", amount: "", notes: "" } });
    const save = useApiMutation((d) => addTripCost(trip.id, compact({ ...d, currency, receipt_photo_url: receipt ?? undefined })), {
        success: "Cost recorded",
        invalidate: ["trip", "trips"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Log a trip cost"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save cost</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Type" options={TRIP_COST_TYPE} {...register("cost_type")} />
                    <TextField label={`Amount (${currency})`} type="number" min="0" required {...register("amount")} error={errors.amount} />
                </FormGrid>
                <TextareaField label="Notes" rows={2} {...register("notes")} />
                <div>
                    <p className="mb-1.5 text-sm font-semibold text-ink">Receipt</p>
                    <FileUpload value={receipt} onChange={setReceipt} accept="image/*" label="Photo of receipt" />
                </div>
            </div>
        </Modal>
    );
}

function PodModal({ trip, open, onClose }) {
    const [signature, setSignature] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [gps, setGps] = useState(null);
    const [err, setErr] = useState(null);
    const sigRef = useRef(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(podSchema), defaultValues: { recipient_name: "", delivered_at: toLocalInput(new Date()) } });
    const save = useApiMutation(
        ({ sigUrl, ...d }) =>
            addProofOfDelivery(
                trip.id,
                compact({ ...d, delivered_at: toIso(d.delivered_at), signature_url: sigUrl, delivery_photo_url: photo ?? undefined, gps_latitude: gps?.[0], gps_longitude: gps?.[1] })
            ),
        { success: "Delivery confirmed", invalidate: ["trip", "trips"], onSuccess: onClose }
    );
    const locate = () =>
        navigator.geolocation?.getCurrentPosition(
            (p) => setGps([p.coords.latitude, p.coords.longitude]),
            () => setErr("Location unavailable; the delivery is saved without GPS.")
        );
    const onValidPod = async (d) => {
        setErr(null);
        let sigUrl = signature;
        if (!sigUrl && sigRef.current?.hasDirtyStrokes()) {
            sigUrl = await sigRef.current.ensureSaved();
        }
        if (!sigUrl) return setErr("The recipient must sign.");
        save.mutate({ ...d, sigUrl });
    };
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="Proof of delivery"
            description="Photo, recipient signature, time and location."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button
                        variant="primary"
                        loading={save.isPending}
                        onClick={(e) => handleSubmit(onValidPod)(e)}
                    >
                        Confirm delivery
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <TextField label="Received by" required {...register("recipient_name")} error={errors.recipient_name} />
                    <TextField label="Delivered at" type="datetime-local" required {...register("delivered_at")} error={errors.delivered_at} />
                </FormGrid>
                <div className="flex flex-wrap items-center gap-3">
                    <FileUpload value={photo} onChange={setPhoto} accept="image/*" label="Delivery photo" />
                    <Button size="sm" variant="ghost" icon={MapPinIcon} onClick={locate}>
                        {gps ? `${gps[0].toFixed(4)}, ${gps[1].toFixed(4)}` : "Add my location"}
                    </Button>
                </div>
                <SignaturePad ref={sigRef} value={signature} onChange={setSignature} label="Recipient signature" />
                {err && <Notice tone="warning">{err}</Notice>}
            </div>
        </Modal>
    );
}

export default function TripDetail() {
    const { id } = useParams();
    const { can, tenant } = useAuth();
    const [modal, setModal] = useState(null);
    const [endMileage, setEndMileage] = useState("");
    const [endFuel, setEndFuel] = useState(0.5);
    const [postNotes, setPostNotes] = useState("");
    const [createInv, setCreateInv] = useState(true);
    const [closeErr, setCloseErr] = useState(null);
    const trip = useTrip(id);
    const t = trip.data;
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const drivers = useDrivers({}, { enabled: can("driver.view") });
    const customer = useCustomer(t?.customer_id, { enabled: !!t && can("customer.view") });
    const vehicleById = useLookup(vehicles.data);
    const driverById = useLookup(drivers.data);
    const vatRate = Math.round((tenant?.tax_settings?.vat_rate ?? 0.18) * 100);
    const close = useApiMutation(
        () =>
            closeTrip(id, {
                ...(endMileage !== "" ? { ending_mileage: Number(endMileage) } : {}),
                fuel_level: endFuel,
                post_trip_notes: postNotes.trim() || null,
                create_invoice: createInv,
            }),
        {
            success: (res) => (res?.invoice_number ? `Trip closed · Invoice ${res.invoice_number} created` : "Trip closed"),
            invalidate: ["trip", "trips", "vehicles", "drivers", "invoices"],
            onSuccess: () => setModal(null),
        }
    );

    if (trip.isLoading) return <Spinner />;
    if (trip.isError) return <ErrorState error={trip.error} onRetry={trip.refetch} />;

    const pod = t.pod || t.proof_of_delivery;
    const truck = vehicleById.get(t.truck_id);
    const running = ["DISPATCHED", "IN_TRANSIT"].includes(t.status);

    return (
        <>
            <Link to="/trips" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Trips
            </Link>
            <PageHeader
                overline="Trip"
                title={`${t.origin} → ${t.destination}`}
                actions={
                    <>
                        {running && can("trip.update") && <Button icon={PlusIcon} onClick={() => setModal("cost")}>Log cost</Button>}
                        {running && !pod && can("trip.complete") && <Button variant="primary" icon={PackageIcon} onClick={() => setModal("pod")}>Confirm delivery</Button>}
                        {t.status === "DELIVERED" && can("trip.complete") && (
                            <Button variant="primary" icon={CheckCircleIcon} onClick={() => setModal("close")}>Close trip</Button>
                        )}
                    </>
                }
            >
                <div className="mt-2 flex items-center gap-2">
                    <Mono>{t.trip_number}</Mono>
                    <StatusBadge kind="trip" value={t.status} />
                </div>
            </PageHeader>

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Kpi featured label="Revenue" value={<Money value={t.revenue} />} />
                <Kpi label="Costs" value={<Money value={t.total_costs} />} />
                <Kpi label="Trip margin" value={<Money value={t.trip_margin} />} tone={t.trip_margin < 0 ? "danger" : "green"} />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <Card>
                        <CardHeader title="Job" />
                        <DescriptionList
                            items={[
                                ["Customer", customer.data?.name],
                                ["Truck", truck ? <Link to={`/fleet/${truck.id}`} className="inline-flex items-center gap-2 hover:underline"><Plate>{truck.plate_number}</Plate>{truck.make} {truck.model}</Link> : "—"],
                                ["Trailer", t.trailer_id ? vehicleById.get(t.trailer_id)?.plate_number : "None"],
                                ["Driver", driverById.get(t.driver_id)?.full_name ?? "Not assigned"],
                                ["Cargo", `${label(t.cargo_type)} · ${t.cargo_weight_tonnes} t${t.cargo_volume_m3 ? ` · ${t.cargo_volume_m3} m³` : ""}`],
                                ["Planned", `${fmtDateTime(t.planned_start)} → ${fmtDateTime(t.planned_end)}`],
                                ["Actual start", fmtDateTime(t.actual_start)],
                                ["Actual end", fmtDateTime(t.actual_end)],
                            ]}
                        />
                    </Card>
                    <Card padded={false}>
                        <div className="px-4 pt-4 md:px-6 md:pt-5"><CardHeader title="Costs" description="Fuel, tolls, border fees, allowance and loading." /></div>
                        <DataTable
                            rows={t.costs ?? []}
                            empty={<EmptyState title="No costs logged" className="py-8" />}
                            columns={[
                                { key: "type", header: "Type", cell: (c) => label(c.cost_type) },
                                { key: "notes", header: "Notes", cell: (c) => c.notes || "—" },
                                { key: "rcpt", header: "Receipt", cell: (c) => (c.receipt_photo_url ? <a href={c.receipt_photo_url} target="_blank" rel="noreferrer" className="text-link underline">View</a> : "—") },
                                { key: "amt", header: "Amount", align: "right", cell: (c) => <Money value={c.amount} currency={c.currency} /> },
                            ]}
                        />
                    </Card>
                </div>
                <div className="flex flex-col gap-6">
                    <Card>
                        <CardHeader title="Stops" />
                        {(t.stops ?? []).length === 0 ? (
                            <p className="text-sm text-muted">Direct trip, no stops.</p>
                        ) : (
                            <ol className="flex flex-col gap-3">
                                {t.stops.map((s) => (
                                    <li key={s.id} className="flex gap-3">
                                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-bold">{s.stop_order}</span>
                                        <span className="text-sm text-ink">{s.location_name}{s.arrival_time ? ` · ${fmtDateTime(s.arrival_time)}` : ""}</span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </Card>
                    <Card>
                        <CardHeader title="Proof of delivery" />
                        {pod ? (
                            <div className="flex flex-col gap-2 text-sm">
                                <p className="text-ink"><strong>{pod.recipient_name}</strong> · {fmtDateTime(pod.delivered_at)}</p>
                                {pod.delivery_photo_url && <img src={pod.delivery_photo_url} alt="Delivery" className="rounded-lg" />}
                                <div className="rounded-lg bg-white p-2"><img src={pod.signature_url} alt="Recipient signature" className="h-16" /></div>
                                {pod.gps_latitude && pod.gps_longitude && (
                                    <div className="flex flex-col gap-2">
                                        <p className="text-muted">GPS {pod.gps_latitude.toFixed(4)}, {pod.gps_longitude.toFixed(4)}</p>
                                        <iframe
                                            title="Delivery location map"
                                            className="h-44 w-full rounded-lg border border-line"
                                            loading="lazy"
                                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${pod.gps_longitude - 0.01},${pod.gps_latitude - 0.01},${pod.gps_longitude + 0.01},${pod.gps_latitude + 0.01}&layer=mapnik&marker=${pod.gps_latitude},${pod.gps_longitude}`}
                                        />
                                        <a
                                            href={`https://www.openstreetmap.org/?mlat=${pod.gps_latitude}&mlon=${pod.gps_longitude}#map=15/${pod.gps_latitude}/${pod.gps_longitude}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs font-medium text-link hover:underline"
                                        >
                                            Open map in OpenStreetMap ↗
                                        </a>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-muted">Not delivered yet.</p>
                        )}
                    </Card>
                </div>
            </div>

            <CostModal trip={t} open={modal === "cost"} onClose={() => setModal(null)} />
            <PodModal trip={t} open={modal === "pod"} onClose={() => setModal(null)} />
            <Modal
                open={modal === "close"}
                onClose={() => setModal(null)}
                title="Close trip & post-trip inspection"
                description="Record post-trip odometer, fuel and condition, generate the final invoice, and release the truck and driver."
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
                        <Button
                            variant="primary"
                            loading={close.isPending}
                            onClick={() => {
                                if (endMileage !== "" && truck && Number(endMileage) < truck.current_mileage) {
                                    setCloseErr(`Ending odometer cannot be below ${truck.current_mileage.toLocaleString()} km.`);
                                    return;
                                }
                                setCloseErr(null);
                                close.mutate();
                            }}
                        >
                            Close trip
                        </Button>
                    </>
                }
            >
                <div className="flex flex-col gap-4">
                    {closeErr && <Notice tone="warning">{closeErr}</Notice>}
                    <TextField
                        label="Ending odometer (km)"
                        type="number"
                        min={truck?.current_mileage ?? 0}
                        placeholder={truck ? String(truck.current_mileage) : "0"}
                        value={endMileage}
                        onChange={(e) => setEndMileage(e.target.value)}
                        hint={truck ? `Last recorded: ${truck.current_mileage.toLocaleString()} km` : undefined}
                    />
                    <FuelGauge label="Fuel level" value={endFuel} onChange={setEndFuel} />
                    <TextareaField label="Post-trip inspection notes" rows={2} value={postNotes} onChange={(e) => setPostNotes(e.target.value)} placeholder="Tyres, lights, cargo bay clean, no new damage…" />
                    <Checkbox label={`Generate final customer invoice with tax (${vatRate}% VAT)`} checked={createInv} onChange={(e) => setCreateInv(e.target.checked)} />
                </div>
            </Modal>
        </>
    );
}
