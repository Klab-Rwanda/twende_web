import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowLeftIcon,
    ArrowsLeftRightIcon,
    ArrowUUpLeftIcon,
    CalendarPlusIcon,
    KeyIcon,
    PiggyBankIcon,
    PlusIcon,
    PrinterIcon,
    ReceiptIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import PdfButton from "../../components/PdfButton.jsx";
import CommunicationLog from "../../components/CommunicationLog.jsx";
import {
    useApiMutation,
    useBranches,
    useContract,
    useCustomer,
    useDamages,
    useDeposits,
    useInvoices,
    useLookup,
    useVehicle,
    useVehicles,
} from "../../hooks/queries.js";
import { addCharge, extendRental, swapVehicle } from "../../api/operations.js";
import { createDeposit } from "../../api/finance.js";
import { fmtDate, fmtDateTime, label, relativeDays, toIso, toLocalInput } from "../../lib/format.js";
import { CONTRACT_LINE_TYPE, PAYMENT_METHOD } from "../../lib/enums.js";
import { isOutOnRent } from "../../lib/status.js";
import { chargeSchema, compact, depositSchema, extendSchema } from "../../validations/schemas.js";
import { Badge, Card, CardHeader, DescriptionList, Mono, Money, PageHeader, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import { FuelGauge } from "../../components/Inspection.jsx";

function ChargeModal({ contract, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(chargeSchema),
        defaultValues: { line_type: "FINE_RECHARGE", description: "", quantity: 1, unit_price: 0, tax_rate: 18 },
    });
    const save = useApiMutation((d) => addCharge(contract.id, { ...d, tax_rate: d.tax_rate / 100 }), {
        success: "Charge added",
        invalidate: ["contract", "contracts", "rentals-active"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add a charge"
            description="Fines, tolls, parking or extra services during the rental."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Add charge</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <SelectField label="Type" options={CONTRACT_LINE_TYPE} {...register("line_type")} />
                <TextField label="Description" required {...register("description")} error={errors.description} />
                <FormGrid cols={3}>
                    <TextField label="Quantity" type="number" min="1" step="any" {...register("quantity")} error={errors.quantity} />
                    <TextField label={`Unit price (${currency})`} type="number" min="0" {...register("unit_price")} error={errors.unit_price} />
                    <TextField label="VAT %" type="number" min="0" max="100" {...register("tax_rate")} error={errors.tax_rate} />
                </FormGrid>
            </div>
        </Modal>
    );
}

function ExtendModal({ contract, open, onClose }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(extendSchema),
        defaultValues: {
            new_expected_return: toLocalInput(new Date(new Date(contract.expected_return_datetime).getTime() + 86400000)),
            reason: "",
        },
    });
    const save = useApiMutation((d) => extendRental(contract.id, compact({ ...d, new_expected_return: toIso(d.new_expected_return) })), {
        success: "Rental extended",
        invalidate: ["contract", "contracts", "rentals-active"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Extend rental"
            description="Availability is rechecked and charges recalculated. A conflicting booking blocks the extension."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Extend</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <p className="text-sm text-muted">Current return: {fmtDateTime(contract.expected_return_datetime)}</p>
                <TextField label="New return" type="datetime-local" required {...register("new_expected_return")} error={errors.new_expected_return} />
                <TextareaField label="Reason" rows={2} {...register("reason")} />
            </div>
        </Modal>
    );
}

function DepositModal({ contract, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(depositSchema), defaultValues: { amount: "", payment_method: "MTN_MOMO", notes: "" } });
    const save = useApiMutation((d) => createDeposit(compact({ ...d, contract_id: contract.id, customer_id: contract.customer_id })), {
        success: (d) => `Deposit ${d.deposit_number} recorded`,
        invalidate: ["deposits", "dashboard"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Record deposit"
            description="Deposits must be received before handover unless the customer has credit terms."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Record deposit</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <TextField label={`Amount (${currency})`} type="number" min="0" required {...register("amount")} error={errors.amount} />
                    <SelectField label="Method" options={PAYMENT_METHOD} {...register("payment_method")} />
                </FormGrid>
                <TextareaField label="Notes" rows={2} placeholder="MoMo reference, receipt number…" {...register("notes")} />
            </div>
        </Modal>
    );
}

function SwapVehicleModal({ contract, currentVehicle, open, onClose }) {
    const vehicles = useVehicles({ status: "AVAILABLE" }, { enabled: open });
    const [newVehicleId, setNewVehicleId] = useState("");
    const [oldMileage, setOldMileage] = useState(() => String(currentVehicle?.current_mileage ?? 0));
    const [oldFuel, setOldFuel] = useState(0.5);
    const [newMileage, setNewMileage] = useState("");
    const [newFuel, setNewFuel] = useState(1);
    const [reason, setReason] = useState("");
    const [formError, setFormError] = useState(null);

    const candidateVehicles = (vehicles.data ?? []).filter((v) => v.id !== contract.vehicle_id);
    const save = useApiMutation(
        () =>
            swapVehicle(contract.id, {
                new_vehicle_id: newVehicleId,
                swap_mileage_old: Number(oldMileage) || 0,
                swap_fuel_old: oldFuel,
                swap_mileage_new: Number(newMileage) || 0,
                swap_fuel_new: newFuel,
                reason: reason.trim(),
            }),
        {
            success: "Vehicle swapped",
            invalidate: ["contract", "contracts", "vehicles", "vehicle", "rentals-active"],
            onSuccess: onClose,
        }
    );

    const onSelectVehicle = (id) => {
        setNewVehicleId(id);
        setFormError(null);
        const picked = candidateVehicles.find((v) => v.id === id);
        if (picked) setNewMileage(String(picked.current_mileage ?? 0));
    };

    const submit = () => {
        if (!newVehicleId) return setFormError("Choose a replacement vehicle.");
        if (!reason.trim()) return setFormError("Enter the reason for the vehicle swap.");
        setFormError(null);
        save.mutate();
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Swap vehicle"
            description="Transfer this active rental to a replacement vehicle and log an amendment."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={submit}>
                        Confirm swap
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {formError && <Notice tone="warning">{formError}</Notice>}
                {vehicles.isLoading ? (
                    <Spinner label="Loading available vehicles" className="py-4" />
                ) : candidateVehicles.length === 0 ? (
                    <Notice tone="warning">No other available vehicles are ready for a swap right now.</Notice>
                ) : (
                    <SelectField
                        label="Replacement vehicle"
                        required
                        placeholder="Select available vehicle…"
                        value={newVehicleId}
                        onChange={(e) => onSelectVehicle(e.target.value)}
                        options={candidateVehicles.map((v) => [v.id, `${v.plate_number} — ${v.make} ${v.model}`])}
                    />
                )}
                <FormGrid>
                    <TextField label="Old vehicle mileage (km)" type="number" min="0" value={oldMileage} onChange={(e) => setOldMileage(e.target.value)} />
                    <TextField label="New vehicle mileage (km)" type="number" min="0" value={newMileage} onChange={(e) => setNewMileage(e.target.value)} />
                </FormGrid>
                <FuelGauge label="Old vehicle fuel level" value={oldFuel} onChange={setOldFuel} />
                <FuelGauge label="Replacement vehicle fuel level" value={newFuel} onChange={setNewFuel} />
                <TextareaField label="Reason" required rows={2} placeholder="Mechanical fault, customer request…" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
        </Modal>
    );
}

export default function ContractDetail() {
    const { id } = useParams();
    const { can } = useAuth();
    const [modal, setModal] = useState(null);
    const contract = useContract(id);
    const c = contract.data;
    const customer = useCustomer(c?.customer_id, { enabled: !!c && can("customer.view") });
    const vehicle = useVehicle(c?.vehicle_id, { enabled: !!c });
    const branches = useBranches();
    const deposits = useDeposits({ contract_id: id }, { enabled: can("deposit.view") });
    const invoices = useInvoices({ customer_id: c?.customer_id }, { enabled: !!c && can("invoice.view") });
    const damages = useDamages({ contract_id: id }, { enabled: can("damage.view") });
    const branchById = useLookup(branches.data);

    if (contract.isLoading) return <Spinner />;
    if (contract.isError) return <ErrorState error={contract.error} onRetry={contract.refetch} />;

    const total = (c.lines ?? []).reduce((s, l) => s + Number(l.total_amount || 0), 0);
    const overdue = isOutOnRent(c) && new Date(c.expected_return_datetime) < new Date();
    const contractInvoices = (invoices.data ?? []).filter((i) => i.contract_id === c.id);
    const held = (deposits.data ?? []).reduce((s, d) => s + Number(d.held_amount || 0), 0);
    const canUpdate = can("contract.update");

    return (
        <>
            <Link to="/rentals" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink print:hidden">
                <ArrowLeftIcon className="size-4" /> Rentals
            </Link>
            <PageHeader
                overline="Contract"
                title={<Mono className="!text-[28px] !font-bold">{c.contract_number}</Mono>}
                actions={
                    <div className="flex flex-wrap gap-2 print:hidden">
                        <Button variant="ghost" icon={PrinterIcon} onClick={() => window.print()}>Print</Button>
                        <PdfButton path={`/documents/contracts/${c.id}.pdf`} filename={`${c.contract_number}.pdf`}>Contract PDF</PdfButton>
                        {isOutOnRent(c) && canUpdate && (
                            <>
                                <Button icon={PlusIcon} onClick={() => setModal("charge")}>Add charge</Button>
                                <Button icon={CalendarPlusIcon} onClick={() => setModal("extend")}>Extend</Button>
                                <Button icon={ArrowsLeftRightIcon} onClick={() => setModal("swap")}>Swap vehicle</Button>
                                <ButtonLink to={`/rentals/${c.id}/return`} variant="primary" icon={ArrowUUpLeftIcon}>Receive return</ButtonLink>
                            </>
                        )}
                        {c.status === "DRAFT" && canUpdate && (
                            <ButtonLink to={`/rentals/${c.id}/handover`} variant="primary" icon={KeyIcon}>Hand over vehicle</ButtonLink>
                        )}
                    </div>
                }
            >
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    {overdue ? <Badge tone="danger">Overdue · {relativeDays(c.expected_return_datetime)}</Badge> : <StatusBadge kind="contract" value={c.status} />}
                    {c.booking_id && (
                        <Link to={`/bookings/${c.booking_id}`} className="text-sm text-link hover:underline">
                            From booking
                        </Link>
                    )}
                </div>
            </PageHeader>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <Card tone="navy">
                        <CardHeader title="Rental" />
                        <DescriptionList
                            items={[
                                ["Customer", customer.data ? <Link to={`/customers/${customer.data.id}`} className="hover:underline">{customer.data.name}</Link> : "—"],
                                ["Phone", customer.data?.phone],
                                [
                                    "Vehicle",
                                    vehicle.data ? (
                                        <Link to={`/fleet/${vehicle.data.id}`} className="inline-flex items-center gap-2 hover:underline">
                                            <Plate>{vehicle.data.plate_number}</Plate> {vehicle.data.make} {vehicle.data.model}
                                        </Link>
                                    ) : "—",
                                ],
                                ["Mileage now", vehicle.data ? `${vehicle.data.current_mileage.toLocaleString()} km` : "—"],
                                ["Start", fmtDateTime(c.start_datetime)],
                                ["Expected return", fmtDateTime(c.expected_return_datetime)],
                                ["Actual return", c.actual_return_datetime ? fmtDateTime(c.actual_return_datetime) : "—"],
                                ["Pickup branch", branchById.get(c.pickup_branch_id)?.name],
                                ["Return branch", c.return_branch_id ? branchById.get(c.return_branch_id)?.name : "Same as pickup"],
                                ["Driver", c.driver_name ? `${c.driver_name}${c.driver_phone ? ` · ${c.driver_phone}` : ""}` : c.assigned_driver_id ? "Assigned" : "Self-drive"],
                            ]}
                        />
                    </Card>

                    <Card padded={false}>
                        <div className="px-4 pt-4 md:px-6 md:pt-5">
                            <CardHeader title="Charges" description="Locked once signed. Changes are added as new lines." />
                        </div>
                        <DataTable
                            rows={c.lines ?? []}
                            empty={<EmptyState title="No charges yet" className="py-8" />}
                            columns={[
                                { key: "type", header: "Type", cell: (l) => label(l.line_type) },
                                { key: "desc", header: "Description", cell: (l) => l.description },
                                { key: "qty", header: "Qty", align: "right", cell: (l) => Number(l.quantity).toLocaleString() },
                                { key: "unit", header: "Unit price", align: "right", cell: (l) => <Money value={l.unit_price} />, hideOnMobile: true },
                                { key: "tax", header: "VAT", align: "right", cell: (l) => <Money value={l.tax_amount} />, hideOnMobile: true },
                                { key: "total", header: "Total", align: "right", cell: (l) => <Money value={l.total_amount} strong /> },
                            ]}
                        />
                        <div className="flex justify-end gap-6 border-t border-line px-4 py-4 md:px-6">
                            <span className="font-semibold text-ink">Total charges</span>
                            <span className="t-amount text-ink"><Money value={total} /></span>
                        </div>
                    </Card>

                    {can("damage.view") && (
                        <Card padded={false}>
                            <div className="px-4 pt-4 md:px-6 md:pt-5">
                                <CardHeader title="Damage on this rental" />
                            </div>
                            <DataTable
                                query={damages}
                                empty={<EmptyState title="No damage recorded" className="py-8" />}
                                columns={[
                                    { key: "type", header: "Type", cell: (d) => label(d.damage_type) },
                                    { key: "loc", header: "Location", cell: (d) => d.location_on_vehicle },
                                    { key: "sev", header: "Severity", cell: (d) => <StatusBadge kind="severity" value={d.severity} /> },
                                    { key: "cost", header: "Estimate", align: "right", cell: (d) => <Money value={d.estimated_repair_cost} /> },
                                    { key: "st", header: "Status", cell: (d) => <StatusBadge kind="damage" value={d.status} /> },
                                ]}
                            />
                        </Card>
                    )}
                    <Card padded={false} className="print:hidden">
                        <div className="px-4 pt-4"><CardHeader title="Contact log" description="Calls, messages and notes about this rental." /></div>
                        <CommunicationLog contractId={c.id} />
                    </Card>
                </div>

                <div className="flex flex-col gap-6">
                    {can("deposit.view") && (
                        <Card>
                            <CardHeader
                                title="Deposit"
                                actions={
                                    can("deposit.manage") &&
                                    (c.status === "DRAFT" || isOutOnRent(c)) && (
                                        <Button size="sm" icon={PiggyBankIcon} onClick={() => setModal("deposit")}>Record</Button>
                                    )
                                }
                            />
                            <p className="text-sm text-muted">Held</p>
                            <p className="t-amount text-ink"><Money value={held} /></p>
                            <ul className="mt-3 flex flex-col gap-2">
                                {(deposits.data ?? []).map((d) => (
                                    <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                                        <Mono>{d.deposit_number}</Mono>
                                        <StatusBadge kind="deposit" value={d.status} />
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                    {can("invoice.view") && (
                        <Card>
                            <CardHeader title="Invoices" />
                            {contractInvoices.length === 0 ? (
                                <p className="text-sm text-muted">The final invoice is created when the vehicle is returned.</p>
                            ) : (
                                <ul className="flex flex-col gap-2">
                                    {contractInvoices.map((i) => (
                                        <li key={i.id}>
                                            <Link to={`/finance/invoices/${i.id}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-sunken">
                                                <span className="flex items-center gap-2">
                                                    <ReceiptIcon className="size-4 text-muted" />
                                                    <Mono>{i.invoice_number}</Mono>
                                                </span>
                                                <StatusBadge kind="invoice" value={i.status} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    )}
                    <Card>
                        <CardHeader title="Customer signature" />
                        {c.customer_signature_url ? (
                            <div className="rounded-lg bg-white p-2">
                                <img src={c.customer_signature_url} alt="Customer signature" className="h-20" />
                            </div>
                        ) : (
                            <p className="text-sm text-muted">Signed at handover.</p>
                        )}
                        <p className="mt-2 text-xs text-muted">Created {fmtDate(c.created_at)}</p>
                    </Card>
                </div>
            </div>

            <ChargeModal contract={c} open={modal === "charge"} onClose={() => setModal(null)} />
            {modal === "extend" && <ExtendModal contract={c} open onClose={() => setModal(null)} />}
            {modal === "swap" && <SwapVehicleModal contract={c} currentVehicle={vehicle.data} open onClose={() => setModal(null)} />}
            <DepositModal contract={c} open={modal === "deposit"} onClose={() => setModal(null)} />
        </>
    );
}
