import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUUpLeftIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useCategories, useContract, useCustomer, useLookup, useVehicle } from "../../hooks/queries.js";
import { returnVehicle } from "../../api/operations.js";
import { CHECKLIST_ITEMS, REQUIRED_PHOTOS, TRUCK_CHECKLIST_ITEMS } from "../../lib/enums.js";
import { fmtDateTime, money, relativeDays, toIso, toLocalInput } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { isOutOnRent } from "../../lib/status.js";
import { Badge, Card, Mono, Plate } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, FormGrid, Input, SelectField, TextField } from "../../components/ui/Form.jsx";
import { ConfirmDialog } from "../../components/ui/Modal.jsx";
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import { PhotoSlots, SignaturePad } from "../../components/Capture.jsx";
import { Checklist, FuelGauge, Stepper } from "../../components/Inspection.jsx";

const STEPS = ["Mileage and fuel", "Checklist", "Photos", "Extra charges", "Confirm"];

function loadDraft(key) {
    try {
        const raw = sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

const fmtFuel = (v) => (v == null ? "—" : v === 0 ? "Empty" : v === 1 ? "Full" : `${Math.round(v * 8)}/8`);

export default function Return() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { can, currency } = useAuth();
    const draftKey = `twende.return.${id}`;
    const [initialDraft] = useState(() => loadDraft(draftKey));

    const contract = useContract(id);
    const c = contract.data;
    const vehicle = useVehicle(c?.vehicle_id, { enabled: !!c });
    const customer = useCustomer(c?.customer_id, { enabled: !!c && can("customer.view") });
    const categories = useCategories();
    const branches = useBranches();
    const categoryById = useLookup(categories.data);

    const [step, setStep] = useState(() => initialDraft?.step ?? 0);
    const [returnedAt, setReturnedAt] = useState(() => initialDraft?.returnedAt ?? toLocalInput(new Date()));
    const [returnBranchId, setReturnBranchId] = useState(() => initialDraft?.returnBranchId ?? "");
    const [mileage, setMileage] = useState(() => initialDraft?.mileage ?? "");
    const [fuel, setFuel] = useState(() => initialDraft?.fuel ?? null);
    const [checklist, setChecklist] = useState(() => initialDraft?.checklist ?? {});
    const [photos, setPhotos] = useState(() => initialDraft?.photos ?? {});
    const [fees, setFees] = useState(
        () => initialDraft?.fees ?? { cleaning_fee: "", damage_fee: "", missing_equipment_fee: "", one_way_fee: "" }
    );
    const [signature, setSignature] = useState(() => initialDraft?.signature ?? null);
    const [stepError, setStepError] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const sigRef = useRef(null);

    useEffect(() => {
        try {
            sessionStorage.setItem(
                draftKey,
                JSON.stringify({ step, returnedAt, returnBranchId, mileage, fuel, checklist, photos, fees, signature })
            );
        } catch {
            // Ignore storage unavailability
        }
    }, [draftKey, step, returnedAt, returnBranchId, mileage, fuel, checklist, photos, fees, signature]);

    const save = useApiMutation((body) => returnVehicle(id, body), {
        success: (inv) => `Vehicle received. Final bill ${inv.invoice_number} created.`,
        invalidate: ["contract", "contracts", "rentals-active", "vehicles", "vehicle", "dashboard", "invoices"],
        onSuccess: (inv) => {
            try {
                sessionStorage.removeItem(draftKey);
            } catch {
                // Ignore storage unavailability
            }
            navigate(can("invoice.view") ? `/finance/invoices/${inv.id}` : `/rentals/${id}`);
        },
        errorToast: false,
    });

    if (contract.isLoading || vehicle.isLoading) return <Spinner />;
    if (contract.isError) return <ErrorState error={contract.error} onRetry={contract.refetch} />;
    if (!isOutOnRent(c))
        return (
            <Notice tone="info" title="Not an active rental">
                This contract is {c.status.toLowerCase()}. <Link className="underline" to={`/rentals/${id}`}>Open the contract</Link>.
            </Notice>
        );

    const v = vehicle.data;
    const before = c?.handover_inspection;
    const beforePhotos = before?.checklist_data?.photos ?? {};
    const beforeList = before?.photos ?? [];
    const beforeNotes = before?.checklist_data?.notes;

    const startKm = v?.current_mileage ?? 0;
    const isTruck = categoryById.get(v?.category_id)?.vehicle_class === "TRUCK";
    const items = isTruck ? [...CHECKLIST_ITEMS, ...TRUCK_CHECKLIST_ITEMS] : CHECKLIST_ITEMS;
    const late = new Date(returnedAt) > new Date(c.expected_return_datetime);
    const missingPhotos = REQUIRED_PHOTOS.filter(([k]) => !photos[k]);
    const issues = items.filter(([k]) => checklist[k] === "issue");
    const drivenKm = mileage !== "" ? Math.max(0, Number(mileage) - startKm) : 0;
    const fuelShort = before?.fuel_fraction != null && fuel != null && fuel < before.fuel_fraction;

    const validate = () => {
        if (step === 0) {
            if (mileage === "") return "Enter the odometer reading.";
            if (Number(mileage) < startKm) return `Return mileage cannot be lower than the handover mileage of ${startKm.toLocaleString()} km.`;
            if (fuel === null) return "Set the fuel level.";
        }
        if (step === 1 && items.some(([k]) => !checklist[k])) return "Mark every item as OK or Issue.";
        if (step === 2 && missingPhotos.length) return `Take the remaining photos: ${missingPhotos.map(([, l]) => l).join(", ")}.`;
        return null;
    };
    const next = () => {
        const err = validate();
        setStepError(err);
        if (!err) setStep((s) => s + 1);
    };
    const requestSubmit = async () => {
        if (!signature && sigRef.current?.hasDirtyStrokes()) {
            await sigRef.current.ensureSaved();
        }
        setConfirmOpen(true);
    };
    const submit = () =>
        save.mutate({
            return_datetime: toIso(returnedAt),
            final_mileage: Number(mileage),
            fuel_level: fuel,
            checklist: { items: checklist, photos, captured_at: new Date().toISOString() },
            photos: REQUIRED_PHOTOS.map(([k]) => photos[k]),
            return_branch_id: returnBranchId || c.return_branch_id || c.pickup_branch_id,
            one_way_fee: Number(fees.one_way_fee) || 0,
            cleaning_fee: Number(fees.cleaning_fee) || 0,
            damage_fee: Number(fees.damage_fee) || 0,
            missing_equipment_fee: Number(fees.missing_equipment_fee) || 0,
            ...(signature ? { customer_signature_url: signature } : {}),
        });

    const feeTotal = Object.values(fees).reduce((s, x) => s + (Number(x) || 0), 0);

    return (
        <div className="mx-auto max-w-3xl">
            <Link to={`/rentals/${id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Contract
            </Link>
            <div className="surface-navy mb-6 rounded-2xl p-5 shadow-md md:p-6">
                <p className="flex items-center gap-2 text-[13px] text-muted"><span className="size-1.5 rounded-full bg-amber" aria-hidden />Return</p>
                <h1 className="t-h1 mt-1 flex items-center gap-3">
                    {v && <Plate className="!text-lg">{v.plate_number}</Plate>}
                    <span className="truncate">{v ? `${v.make} ${v.model}` : ""}</span>
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                    <Mono>{c.contract_number}</Mono> · {customer.data?.name} · due {fmtDateTime(c.expected_return_datetime)}
                    {new Date(c.expected_return_datetime) < new Date() && <Badge tone="danger">Overdue {relativeDays(c.expected_return_datetime)}</Badge>}
                </p>
            </div>

            <Stepper steps={STEPS} current={step} onStep={(s) => { setStepError(null); setStep(s); }} />

            <Card>
                {save.isError && <Notice tone="danger" title="Return was not saved" className="mb-4">{apiError(save.error)}</Notice>}

                {step === 0 && (
                    <div className="flex flex-col gap-6">
                        <h2 className="t-h3">Mileage and fuel</h2>
                        <FormGrid>
                            <TextField label="Returned at" type="datetime-local" value={returnedAt} onChange={(e) => setReturnedAt(e.target.value)} />
                            <SelectField
                                label="Return branch"
                                value={returnBranchId || c.return_branch_id || c.pickup_branch_id || ""}
                                onChange={(e) => setReturnBranchId(e.target.value)}
                                options={(branches.data ?? []).map((b) => [b.id, b.name])}
                            />
                        </FormGrid>
                        {late && <Notice tone="warning">Returned after the expected time. Late return is charged beyond the grace period.</Notice>}
                        <Field label="Odometer (km)" required hint={`Handover reading ${startKm.toLocaleString()} km`}>
                            <Input type="number" inputMode="numeric" min={startKm} value={mileage} onChange={(e) => setMileage(e.target.value)} className="h-14 text-xl tabular" autoFocus />
                        </Field>
                        {mileage !== "" && Number(mileage) >= startKm && (
                            <p className="text-sm text-muted">Driven: <strong className="text-ink tabular">{drivenKm.toLocaleString()} km</strong>. Excess km is calculated on the final bill.</p>
                        )}
                        <FuelGauge value={fuel} onChange={setFuel} />
                        {before?.fuel_fraction != null && (
                            <p className="-mt-3 text-xs text-muted">
                                Handover fuel reading: <strong className="text-ink">{fmtFuel(before.fuel_fraction)}</strong>
                            </p>
                        )}
                    </div>
                )}

                {step === 1 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Inspection checklist</h2>
                        <Checklist items={items} value={checklist} onChange={setChecklist} />
                    </div>
                )}

                {step === 2 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Return photos — side-by-side comparison</h2>
                        <p className="text-sm text-muted">Compare each return angle against the handover photo on the left.</p>
                        {beforeNotes && (
                            <Notice tone="info" title="Notes recorded at handover">{beforeNotes}</Notice>
                        )}
                        <div className="flex flex-col gap-4">
                            {REQUIRED_PHOTOS.map(([k, l], idx) => {
                                const beforeUrl = beforePhotos[k] || beforeList[idx];
                                return (
                                    <div key={k} className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-sunken/30 p-3 sm:grid-cols-2">
                                        <div className="flex flex-col gap-1.5">
                                            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md border border-line bg-sunken">
                                                {beforeUrl ? (
                                                    <img src={beforeUrl} alt={`Handover ${l}`} className="size-full object-cover" />
                                                ) : (
                                                    <span className="text-xs text-muted">No handover photo</span>
                                                )}
                                            </div>
                                            <span className="text-xs font-medium text-muted">Handover · {l}</span>
                                        </div>
                                        <PhotoSlots columnsClass="grid-cols-1" slots={[[k, `Return · ${l}`]]} value={photos} onChange={setPhotos} />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Extra charges</h2>
                        <p className="text-sm text-muted">Late return, excess kilometres and fuel shortage are calculated automatically. Add any extra charges not tracked automatically.</p>
                        {issues.length > 0 && (
                            <Notice tone="warning" title="Issues found in the checklist">{issues.map(([, l]) => l).join(", ")}</Notice>
                        )}
                        <FormGrid cols={2}>
                            {[
                                ["cleaning_fee", "Cleaning"],
                                ["damage_fee", "Damage"],
                                ["missing_equipment_fee", "Missing equipment"],
                                ["one_way_fee", "One-way fee"],
                            ].map(([k, l]) => (
                                <TextField key={k} label={`${l} (${currency})`} type="number" min="0" value={fees[k]} onChange={(e) => setFees({ ...fees, [k]: e.target.value })} />
                            ))}
                        </FormGrid>
                        <p className="text-sm text-muted">Damage charges above the company threshold need approval. Record the damage itself in Damage and incidents.</p>
                    </div>
                )}

                {step === 4 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Confirm and build the final bill</h2>
                        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-sunken/40 p-4 text-sm">
                            <dt className="text-muted">Odometer · Distance driven</dt>
                            <dd className="text-right tabular text-ink">
                                {Number(mileage).toLocaleString()} km ({drivenKm.toLocaleString()} km driven)
                            </dd>
                            <dt className="text-muted">Fuel level</dt>
                            <dd className={`text-right tabular ${fuelShort ? "font-semibold text-warning" : "text-ink"}`}>
                                {fmtFuel(fuel)}
                                {before?.fuel_fraction != null ? ` (handover: ${fmtFuel(before.fuel_fraction)})` : ""}
                            </dd>
                            <dt className="text-muted">Return timing</dt>
                            <dd className={`text-right ${late ? "font-semibold text-warning" : "text-ink"}`}>
                                {late ? "Late (automatic fee if past grace)" : "On time"}
                            </dd>
                            <dt className="text-muted">Checklist issues</dt>
                            <dd className="text-right text-ink">{issues.length}</dd>
                            <dt className="text-muted">Extra charges entered</dt>
                            <dd className="text-right font-semibold tabular text-ink">{money(feeTotal, currency)}</dd>
                        </dl>
                        {(late || fuelShort) && (
                            <Notice tone="warning" title="Automatic adjustments will be calculated">
                                {[
                                    late && "Late return charges (beyond grace period)",
                                    fuelShort && `Fuel shortage (${fmtFuel(before?.fuel_fraction)} → ${fmtFuel(fuel)})`,
                                    "Plus any excess km or deposit offset",
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </Notice>
                        )}
                        <SignaturePad ref={sigRef} value={signature} onChange={setSignature} label="Customer signature (optional)" />
                    </div>
                )}

                {stepError && <Notice tone="warning" className="mt-4">{stepError}</Notice>}

                <div className="mt-6 flex justify-between gap-2 border-t border-line pt-4">
                    <Button variant="ghost" icon={ArrowLeftIcon} disabled={step === 0} onClick={() => { setStepError(null); setStep((s) => s - 1); }}>
                        Back
                    </Button>
                    {step < STEPS.length - 1 ? (
                        <Button variant="secondary" onClick={next}>
                            Next <ArrowRightIcon className="size-4" />
                        </Button>
                    ) : (
                        <Button variant="primary" size="lg" icon={ArrowUUpLeftIcon} loading={save.isPending} onClick={requestSubmit}>
                            Receive vehicle
                        </Button>
                    )}
                </div>
            </Card>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={() => {
                    setConfirmOpen(false);
                    submit();
                }}
                loading={save.isPending}
                title="Confirm vehicle return?"
                confirmLabel="Receive vehicle"
            >
                This marks rental <Mono>{c.contract_number}</Mono> as returned and generates the final invoice including automatic adjustments and {money(feeTotal, currency)} in extra charges.
            </ConfirmDialog>
        </div>
    );
}
