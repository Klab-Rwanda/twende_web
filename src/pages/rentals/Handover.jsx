import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, KeyIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCategories, useContract, useCustomer, useDeposits, useLookup, useVehicle } from "../../hooks/queries.js";
import { handover } from "../../api/operations.js";
import { CHECKLIST_ITEMS, REQUIRED_PHOTOS, TRUCK_CHECKLIST_ITEMS } from "../../lib/enums.js";
import { fmtDate, money } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { Card, Mono, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, FormGrid, Input, TextareaField, TextField, Checkbox } from "../../components/ui/Form.jsx";
import { ConfirmDialog } from "../../components/ui/Modal.jsx";
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import { PhotoSlots, SignaturePad } from "../../components/Capture.jsx";
import { Checklist, FuelGauge, Stepper } from "../../components/Inspection.jsx";

const STEPS = ["Checks", "Checklist", "Mileage and fuel", "Photos", "Signature"];

function loadDraft(key) {
    try {
        const raw = sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function blockers({ customer, vehicle, contract }) {
    const list = [];
    if (customer?.risk_status === "BLACKLISTED") list.push("The customer is blacklisted.");
    if (customer?.licence_expiry_date && new Date(customer.licence_expiry_date) < new Date(contract.expected_return_datetime))
        list.push(`The customer's licence expires ${fmtDate(customer.licence_expiry_date)}, before the return date.`);
    if (vehicle && !["AVAILABLE", "RESERVED"].includes(vehicle.status))
        list.push(`The vehicle is ${vehicle.status.toLowerCase().replace(/_/g, " ")}; only available or reserved vehicles can be handed over.`);
    return list;
}

export default function Handover() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { can, currency } = useAuth();
    const draftKey = `twende.handover.${id}`;
    const [initialDraft] = useState(() => loadDraft(draftKey));

    const contract = useContract(id);
    const c = contract.data;
    const vehicle = useVehicle(c?.vehicle_id, { enabled: !!c });
    const customer = useCustomer(c?.customer_id, { enabled: !!c && can("customer.view") });
    const deposits = useDeposits({ contract_id: id }, { enabled: can("deposit.view") });
    const categories = useCategories();
    const categoryById = useLookup(categories.data);

    const [step, setStep] = useState(() => initialDraft?.step ?? 0);
    const [checklist, setChecklist] = useState(() => initialDraft?.checklist ?? {});
    const [mileage, setMileage] = useState(() => initialDraft?.mileage ?? "");
    const [fuel, setFuel] = useState(() => initialDraft?.fuel ?? null);
    const [photos, setPhotos] = useState(() => initialDraft?.photos ?? {});
    const [signature, setSignature] = useState(() => initialDraft?.signature ?? null);
    const [truck, setTruck] = useState(() => initialDraft?.truck ?? { seal_number: "", declared_weight_t: "" });
    const [notes, setNotes] = useState(() => initialDraft?.notes ?? "");
    const [stepError, setStepError] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const [overrideReason, setOverrideReason] = useState("");
    const [mockDeposit, setMockDeposit] = useState(false);
    const sigRef = useRef(null);

    useEffect(() => {
        try {
            sessionStorage.setItem(
                draftKey,
                JSON.stringify({ step, checklist, mileage, fuel, photos, signature, truck, notes })
            );
        } catch {
            // Ignore storage unavailability
        }
    }, [draftKey, step, checklist, mileage, fuel, photos, signature, truck, notes]);

    const save = useApiMutation((body) => handover(id, body), {
        success: "Vehicle handed over. Have a good trip.",
        invalidate: ["contract", "contracts", "rentals-active", "vehicles", "vehicle", "dashboard", "bookings", "deposits"],
        onSuccess: () => {
            try {
                sessionStorage.removeItem(draftKey);
            } catch {
                // Ignore storage unavailability
            }
            navigate(`/rentals/${id}`);
        },
        errorToast: false,
    });

    if (contract.isLoading || vehicle.isLoading) return <Spinner />;
    if (contract.isError) return <ErrorState error={contract.error} onRetry={contract.refetch} />;
    if (c.status !== "DRAFT")
        return (
            <Notice tone="info" title="Already handed over">
                This contract is {c.status.toLowerCase()}. <Link className="underline" to={`/rentals/${id}`}>Open the contract</Link>.
            </Notice>
        );

    const v = vehicle.data;
    const isTruck = categoryById.get(v?.category_id)?.vehicle_class === "TRUCK";
    const items = isTruck ? [...CHECKLIST_ITEMS, ...TRUCK_CHECKLIST_ITEMS] : CHECKLIST_ITEMS;
    const blocks = blockers({ customer: customer.data, vehicle: v, contract: c });
    const canOverride = can("contract.approve", "approval.decide");
    const serverBlocked = save.isError && /blocked/i.test(apiError(save.error));
    const overriding = canOverride && overrideReason.trim().length >= 5;
    const overrideField = canOverride && (
        <TextareaField
            label="Override reason (approver)"
            rows={2}
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            hint="At least 5 characters. Recorded in the audit log with your name."
            placeholder="Licence renewal receipt seen; original arrives Monday."
        />
    );
    const held = (deposits.data ?? []).reduce((s, d) => s + Number(d.held_amount || 0), 0);
    const missingPhotos = REQUIRED_PHOTOS.filter(([k]) => !photos[k]);

    const validate = () => {
        if (step === 1 && items.some(([k]) => !checklist[k])) return "Mark every item as OK or Issue.";
        if (step === 2) {
            if (mileage === "" || Number(mileage) < 0) return "Enter the odometer reading.";
            if (fuel === null) return "Set the fuel level.";
        }
        if (step === 3 && missingPhotos.length) return `Take the remaining photos: ${missingPhotos.map(([, l]) => l).join(", ")}.`;
        return null;
    };
    const next = () => {
        const err = validate();
        setStepError(err);
        if (!err) setStep((s) => s + 1);
    };
    const requestSubmit = async () => {
        setStepError(null);
        let sig = signature;
        if (!sig && sigRef.current?.hasDirtyStrokes()) {
            sig = await sigRef.current.ensureSaved();
        }
        if (!sig) return setStepError("The customer must sign to confirm the vehicle condition.");
        setConfirmOpen(true);
    };
    const confirmSubmit = () => {
        save.mutate({
            starting_mileage: Number(mileage),
            fuel_level: fuel,
            checklist: {
                items: checklist,
                photos,
                notes,
                ...(isTruck ? { seal_number: truck.seal_number, declared_weight_t: Number(truck.declared_weight_t) || null } : {}),
                captured_at: new Date().toISOString(),
            },
            photos: REQUIRED_PHOTOS.map(([k]) => photos[k]),
            customer_signature_url: signature,
            mock_deposit_payment: mockDeposit,
            ...(overriding ? { override_reason: overrideReason.trim() } : {}),
        });
    };

    return (
        <div className="mx-auto max-w-3xl">
            <Link to={`/rentals/${id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Contract
            </Link>
            <div className="surface-navy mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 shadow-md md:p-6">
                <div>
                    <p className="flex items-center gap-2 text-[13px] text-muted"><span className="size-1.5 rounded-full bg-amber" aria-hidden />Handover</p>
                    <h1 className="t-h1 mt-1 flex items-center gap-3">
                        {v && <Plate className="!text-lg">{v.plate_number}</Plate>}
                        <span className="truncate">{v ? `${v.make} ${v.model}` : ""}</span>
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        <Mono>{c.contract_number}</Mono> · {customer.data?.name}
                    </p>
                </div>
                {v && <StatusBadge kind="vehicle" value={v.status} />}
            </div>

            <Stepper steps={STEPS} current={step} onStep={(s) => { setStepError(null); setStep(s); }} />

            <Card>
                {save.isError && <Notice tone="danger" title="Handover was not saved" className="mb-4">{apiError(save.error)}</Notice>}
                {serverBlocked && step > 0 && /deposit/i.test(apiError(save.error)) && !mockDeposit && (
                    <div className="mb-4 rounded-xl border border-line bg-sunken/50 p-3">
                        <Checkbox
                            label="Record demo deposit payment at handover (no real money required)"
                            description="Automatically records the required deposit as held so testing handover can proceed."
                            checked={mockDeposit}
                            onChange={(e) => setMockDeposit(e.target.checked)}
                        />
                    </div>
                )}
                {serverBlocked && step > 0 && overrideField && <div className="mb-4">{overrideField}</div>}

                {step === 0 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Before you start</h2>
                        {blocks.length > 0 && overrideField}
                        {blocks.length ? (
                            <Notice tone="danger" title="Handover is blocked">
                                <ul className="list-disc pl-4">{blocks.map((b) => <li key={b}>{b}</li>)}</ul>
                                <p className="mt-1">
                                    {canOverride
                                        ? "You may continue with an override; the reason is kept in the audit log."
                                        : "An authorised override must be recorded by a manager before continuing."}
                                </p>
                            </Notice>
                        ) : (
                            <Notice tone="success" title="Customer and vehicle checks passed" />
                        )}
                        {can("deposit.view") && (
                            <div className="flex flex-col gap-3">
                                <Notice tone={held > 0 ? "info" : "warning"} title={`Deposit held: ${money(held, currency)}`}>
                                    {held > 0
                                        ? "Deposit received."
                                        : mockDeposit
                                          ? "No deposit recorded yet — demo deposit recording is enabled and will mark the required deposit as held on handover."
                                          : "No deposit recorded yet. Record it on the contract unless the customer has credit terms."}
                                </Notice>
                                {held <= 0 && (
                                    <Checkbox
                                        label="Record demo deposit payment at handover (demo / no real money)"
                                        description="Enable only for testing when no real deposit transaction was captured."
                                        checked={mockDeposit}
                                        onChange={(e) => setMockDeposit(e.target.checked)}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                )}

                {step === 1 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Checklist</h2>
                        <Checklist items={items} value={checklist} onChange={setChecklist} />
                        {isTruck && (
                            <FormGrid>
                                <TextField label="Cargo seal number" value={truck.seal_number} onChange={(e) => setTruck({ ...truck, seal_number: e.target.value })} />
                                <TextField label="Declared weight (t)" type="number" min="0" step="0.1" value={truck.declared_weight_t} onChange={(e) => setTruck({ ...truck, declared_weight_t: e.target.value })} />
                            </FormGrid>
                        )}
                        <TextareaField label="Existing damage and notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Scratch on rear bumper, left side…" />
                    </div>
                )}

                {step === 2 && (
                    <div className="flex flex-col gap-6">
                        <h2 className="t-h3">Mileage and fuel</h2>
                        <Field label="Odometer (km)" required hint={v ? `Last recorded ${v.current_mileage.toLocaleString()} km` : undefined}>
                            <Input type="number" inputMode="numeric" min="0" value={mileage} onChange={(e) => setMileage(e.target.value)} className="h-14 text-xl tabular" autoFocus />
                        </Field>
                        <FuelGauge value={fuel} onChange={setFuel} />
                    </div>
                )}

                {step === 3 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Photos</h2>
                        <p className="text-sm text-muted">The full set is required: front, rear, both sides, interior, odometer and fuel gauge.</p>
                        <PhotoSlots slots={REQUIRED_PHOTOS} value={photos} onChange={setPhotos} />
                    </div>
                )}

                {step === 4 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Customer signature</h2>
                        <p className="text-sm text-muted">The customer confirms the vehicle condition, mileage and fuel recorded above.</p>
                        <SignaturePad ref={sigRef} value={signature} onChange={setSignature} />
                    </div>
                )}

                {stepError && <Notice tone="warning" className="mt-4">{stepError}</Notice>}

                <div className="mt-6 flex justify-between gap-2 border-t border-line pt-4">
                    <Button variant="ghost" icon={ArrowLeftIcon} disabled={step === 0} onClick={() => { setStepError(null); setStep((s) => s - 1); }}>
                        Back
                    </Button>
                    {step < STEPS.length - 1 ? (
                        <Button variant="secondary" onClick={next} disabled={step === 0 && blocks.length > 0 && !overriding}>
                            Next <ArrowRightIcon className="size-4" />
                        </Button>
                    ) : (
                        <Button variant="primary" size="lg" icon={KeyIcon} loading={save.isPending} onClick={requestSubmit}>
                            Complete handover
                        </Button>
                    )}
                </div>
            </Card>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => {
                    setConfirmOpen(false);
                    confirmSubmit();
                }}
                loading={save.isPending}
                title="Complete vehicle handover?"
                confirmLabel="Hand over vehicle"
            >
                <p>
                    This starts rental <Mono>{c.contract_number}</Mono> at <strong>{Number(mileage || 0).toLocaleString()} km</strong>
                    {fuel !== null ? ` with fuel at ${fuel === 0 ? "Empty" : fuel === 1 ? "Full" : `${fuel * 8}/8`}` : ""}.
                </p>
                {mockDeposit && <p className="mt-2 text-warning">Demo deposit recording is enabled for this handover.</p>}
            </ConfirmDialog>
        </div>
    );
}
