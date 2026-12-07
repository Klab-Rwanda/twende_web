import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, FileTextIcon, HourglassMediumIcon, KeyIcon, ProhibitIcon } from "@phosphor-icons/react";
import PdfButton from "../../components/PdfButton.jsx";
import CommunicationLog from "../../components/CommunicationLog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
    useApiMutation,
    useBooking,
    useBranches,
    useCategories,
    useContracts,
    useCustomer,
    useDrivers,
    useLookup,
    useVehicle,
} from "../../hooks/queries.js";
import { assignBookingVehicle, cancelBooking, createContract, keepBookingHold, searchAvailability } from "../../api/operations.js";
import { fmtDateTime, label } from "../../lib/format.js";
import { cancelSchema, compact, contractSchema } from "../../validations/schemas.js";
import { Card, CardHeader, DescriptionList, Mono, Money, PageHeader, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";

function KeepHoldButton({ bookingId }) {
    const keep = useApiMutation(() => keepBookingHold(bookingId), { success: "Booking kept: it will not be released", invalidate: ["booking", "bookings"] });
    return (
        <Button size="sm" icon={HourglassMediumIcon} loading={keep.isPending} onClick={() => keep.mutate()}>
            Paid another way: keep it
        </Button>
    );
}

function ContractModal({ booking, open, onClose }) {
    const navigate = useNavigate();
    const needsDriver = booking.rental_type !== "SELF_DRIVE";
    const drivers = useDrivers({}, { enabled: open && needsDriver });
    const { register, handleSubmit } = useForm({
        resolver: zodResolver(contractSchema),
        defaultValues: { assigned_driver_id: booking.assigned_driver_id || "", terms: "" },
    });
    const save = useApiMutation((d) => createContract(compact({ booking_id: booking.id, ...d })), {
        success: (c) => `Contract ${c.contract_number} created`,
        invalidate: ["bookings", "booking", "contracts"],
        onSuccess: (c) => navigate(`/rentals/${c.id}`),
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Generate contract"
            description="Terms, rates, deposit and mileage come from the booking."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>
                        Generate contract
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {!booking.vehicle_id && (
                    <Notice tone="warning">This is a category booking. Assign a specific vehicle before generating the contract.</Notice>
                )}
                {needsDriver && (
                    <SelectField
                        label="Assigned driver"
                        placeholder={drivers.isLoading ? "Loading drivers…" : "Choose a driver"}
                        options={(drivers.data ?? []).filter((d) => d.status === "AVAILABLE").map((d) => [d.id, `${d.full_name} · ${d.licence_classes.join(", ")}`])}
                        hint="Only available drivers are listed."
                        {...register("assigned_driver_id")}
                    />
                )}
                <TextareaField label="Additional terms" rows={4} placeholder="Leave empty to use the company's standard terms" {...register("terms")} />
            </div>
        </Modal>
    );
}

function CancelModal({ booking, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(cancelSchema), defaultValues: { reason: "", cancellation_fee: 0 } });
    const save = useApiMutation((d) => cancelBooking(booking.id, d), {
        success: "Booking cancelled",
        invalidate: ["bookings", "booking", "availability-search"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Cancel ${booking.booking_number}?`}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Keep booking</Button>
                    <Button variant="danger" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>
                        Cancel booking
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <TextareaField label="Reason" required rows={3} {...register("reason")} error={errors.reason} />
                <TextField label={`Cancellation fee (${currency})`} type="number" min="0" {...register("cancellation_fee")} error={errors.cancellation_fee} />
            </div>
        </Modal>
    );
}

function AssignVehicleModal({ booking, open, onClose }) {
    const [vehicleId, setVehicleId] = useState("");
    const params = {
        category_id: booking.category_id,
        branch_id: booking.pickup_branch_id || undefined,
        start_datetime: booking.start_datetime,
        end_datetime: booking.end_datetime,
    };
    const vehicles = useQuery({
        queryKey: ["availability-search", params],
        queryFn: () => searchAvailability(params),
        enabled: open,
    });
    const available = (vehicles.data ?? []).filter((v) => v.is_available);
    const save = useApiMutation(() => assignBookingVehicle(booking.id, { vehicle_id: vehicleId }), {
        success: "Vehicle assigned to booking",
        invalidate: ["bookings", "booking", "availability-search"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Assign vehicle"
            description="Select a vehicle free for this booking period before generating a contract."
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} disabled={!vehicleId} onClick={() => save.mutate()}>
                        Assign vehicle
                    </Button>
                </>
            }
        >
            {vehicles.isLoading ? (
                <Spinner label="Checking availability" className="py-6" />
            ) : vehicles.isError ? (
                <ErrorState error={vehicles.error} onRetry={vehicles.refetch} />
            ) : available.length === 0 ? (
                <Notice tone="warning" title="No vehicles free for these dates">
                    Every vehicle in this category is booked or unavailable between {fmtDateTime(booking.start_datetime)} and {fmtDateTime(booking.end_datetime)}.
                </Notice>
            ) : (
                <SelectField
                    label="Available vehicle"
                    required
                    placeholder="Choose a vehicle…"
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    options={available.map((v) => [v.vehicle_id, `${v.plate_number} — ${v.make} ${v.model}`])}
                />
            )}
        </Modal>
    );
}

export default function BookingDetail() {
    const { id } = useParams();
    const { can } = useAuth();
    const [modal, setModal] = useState(null);
    const booking = useBooking(id);
    const b = booking.data;
    const customer = useCustomer(b?.customer_id, { enabled: !!b && can("customer.view") });
    const vehicle = useVehicle(b?.vehicle_id, { enabled: !!b?.vehicle_id });
    const categories = useCategories();
    const branches = useBranches();
    const contracts = useContracts({ customer_id: b?.customer_id }, { enabled: !!b && can("contract.view") });
    const categoryById = useLookup(categories.data);
    const branchById = useLookup(branches.data);

    if (booking.isLoading) return <Spinner />;
    if (booking.isError) return <ErrorState error={booking.error} onRetry={booking.refetch} />;

    const contract = (contracts.data ?? []).find((c) => c.booking_id === b.id);
    const open = ["DRAFT", "CONFIRMED"].includes(b.status);
    const held = open && b.hold_expires_at;

    return (
        <>
            <Link to="/bookings" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Bookings
            </Link>
            <PageHeader
                overline="Booking"
                title={<Mono className="!text-[28px] !font-bold">{b.booking_number}</Mono>}
                actions={
                    <>
                        <PdfButton path={`/documents/quotations/${b.id}.pdf`} filename={`${b.booking_number}-quotation.pdf`}>Quotation</PdfButton>
                        {open && can("booking.cancel") && (
                            <Button variant="danger-outline" icon={ProhibitIcon} onClick={() => setModal("cancel")}>
                                Cancel
                            </Button>
                        )}
                        {contract && (
                            <ButtonLink to={`/rentals/${contract.id}`} variant="secondary" icon={KeyIcon}>
                                Open contract
                            </ButtonLink>
                        )}
                        {open && !b.vehicle_id && can("booking.update") && (
                            <Button variant="secondary" icon={KeyIcon} onClick={() => setModal("assign-vehicle")}>
                                Assign vehicle
                            </Button>
                        )}
                        {open && !contract && can("contract.create") && (
                            <Button
                                variant="primary"
                                icon={FileTextIcon}
                                onClick={() => setModal("contract")}
                                disabled={!b.vehicle_id}
                                title={!b.vehicle_id ? "Assign a vehicle first before generating the contract" : undefined}
                            >
                                Generate contract
                            </Button>
                        )}
                    </>
                }
            >
                <div className="mt-2 flex items-center gap-2">
                    <StatusBadge kind="booking" value={b.status} />
                    <span className="text-sm text-muted">Created {fmtDateTime(b.created_at)}</span>
                </div>
            </PageHeader>

            {held && (
                <Notice tone="warning" className="mb-6" title={`Unpaid hold: released ${fmtDateTime(b.hold_expires_at)}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>This online booking is cancelled automatically unless it is paid by then. A MoMo payment for the booking keeps it.</span>
                        {can("booking.update") && <KeepHoldButton bookingId={b.id} />}
                    </div>
                </Notice>
            )}
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                <Card>
                    <CardHeader title="Rental" />
                    <DescriptionList
                        items={[
                            ["Pickup", fmtDateTime(b.start_datetime)],
                            ["Return", fmtDateTime(b.end_datetime)],
                            ["Pickup branch", branchById.get(b.pickup_branch_id)?.name],
                            ["Return branch", b.return_branch_id ? branchById.get(b.return_branch_id)?.name : "Same as pickup"],
                            ["Rental type", label(b.rental_type)],
                            ["Driver", b.driver_name ? `${b.driver_name}${b.driver_phone ? ` · ${b.driver_phone}` : ""}` : b.assigned_driver_id ? "Assigned" : b.rental_type === "CHAUFFEUR" ? "Unassigned" : "Self-drive"],
                            ["Source", label(b.source)],
                            ["Category", categoryById.get(b.category_id)?.name],
                            [
                                "Vehicle",
                                vehicle.data ? (
                                    <Link to={`/fleet/${vehicle.data.id}`} className="inline-flex items-center gap-2 hover:underline">
                                        <Plate>{vehicle.data.plate_number}</Plate> {vehicle.data.make} {vehicle.data.model}
                                    </Link>
                                ) : (
                                    "Any vehicle in the category"
                                ),
                            ],
                            ["Notes", b.notes],
                        ]}
                    />
                </Card>
                <Card padded={false}>
                    <div className="px-4 pt-4"><CardHeader title="Contact log" /></div>
                    <CommunicationLog bookingId={b.id} />
                </Card>
                </div>
                <div className="flex flex-col gap-6">
                    <Card tone="navy">
                        <p className="flex items-center gap-2 text-[13px] text-muted">
                            <span className="size-1.5 rounded-full bg-amber" aria-hidden />
                            Quoted total
                        </p>
                        <p className="t-kpi mt-2 text-ink">
                            <Money value={b.quoted_amount} />
                        </p>
                    </Card>
                    <Card>
                        <CardHeader title="Customer" />
                        {customer.data ? (
                            <div className="flex flex-col gap-1">
                                <Link to={`/customers/${customer.data.id}`} className="font-semibold text-ink hover:underline">
                                    {customer.data.name}
                                </Link>
                                <span className="text-sm text-muted tabular">{customer.data.phone}</span>
                                <div className="mt-2">
                                    <StatusBadge kind="risk" value={customer.data.risk_status} />
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-muted">{customer.isLoading ? "Loading…" : "—"}</p>
                        )}
                    </Card>
                </div>
            </div>

            <ContractModal booking={b} open={modal === "contract"} onClose={() => setModal(null)} />
            {modal === "assign-vehicle" && <AssignVehicleModal booking={b} open onClose={() => setModal(null)} />}
            <CancelModal booking={b} open={modal === "cancel"} onClose={() => setModal(null)} />
        </>
    );
}
