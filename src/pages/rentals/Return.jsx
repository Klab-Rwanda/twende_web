import { useState } from "react";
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
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import { PhotoSlots, SignaturePad } from "../../components/Capture.jsx";
import { Checklist, FuelGauge, Stepper } from "../../components/Inspection.jsx";

const STEPS = ["Mileage and fuel", "Checklist", "Photos", "Extra charges", "Confirm"];

export default function Return() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { can, currency } = useAuth();
    const contract = useContract(id);
    const c = contract.data;
    const vehicle = useVehicle(c?.vehicle_id, { enabled: !!c });
    const customer = useCustomer(c?.customer_id, { enabled: !!c && can("customer.view") });
    const categories = useCategories();
    const branches = useBranches();
    const categoryById = useLookup(categories.data);

    const [step, setStep] = useState(0);
    const [returnedAt, setReturnedAt] = useState(() => toLocalInput(new Date()));
    const [returnBranchId, setReturnBranchId] = useState("");
    const [mileage, setMileage] = useState("");
    const [fuel, setFuel] = useState(null);
    const [checklist, setChecklist] = useState({});
    const [photos, setPhotos] = useState({});
    const [fees, setFees] = useState({ cleaning_fee: "", damage_fee: "", missing_equipment_fee: "", one_way_fee: "" });
    const [signature, setSignature] = useState(null);
    const [stepError, setStepError] = useState(null);

    const save = useApiMutation((body) => returnVehicle(id, body), {
        success: (inv) => `Vehicle received. Final bill ${inv.invoice_number} created.`,
        invalidate: ["contract", "contracts", "rentals-active", "vehicles", "vehicle", "dashboard", "invoices"],
        onSuccess: (inv) => navigate(can("invoice.view") ? `/finance/invoices/${inv.id}` : `/rentals/${id}`),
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
    const beforePhotos = before?.photos ?? {};
    const beforeList = before?.photo_list ?? [];
    const beforeNotes = before?.notes;

    // Same starting point the backend bills from: handover reading, or the
    // replacement car's reading at the last swap. Not the car's current mileage.
    const startKm = Number(c.return_start_km ?? before?.odometer ?? v?.current_mileage ?? 0);
    const startFuel = c.return_start_fuel ?? before?.fuel_level;
    const startLabel = c.return_start_source === "SWAP" ? "Reading at vehicle swap" : "Handover reading";
    const isTruck = categoryById.get(v?.category_id)?.vehicle_class === "TRUCK";
    const items = isTruck ? [...CHECKLIST_ITEMS, ...TRUCK_CHECKLIST_ITEMS] : CHECKLIST_ITEMS;
    const late = new Date(returnedAt) > new Date(c.expected_return_datetime);
    const missingPhotos = REQUIRED_PHOTOS.filter(([k]) => !photos[k]);
    const issues = items.filter(([k]) => checklist[k] === "issue");

    const validate = () => {
        if (step === 0) {
            if (mileage === "") return "Enter the odometer reading.";
            if (Number(mileage) < startKm) return `Return mileage cannot be lower than the handover mileage of ${startKm.toLocaleString()} km (RET-07).`;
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

            <Stepper steps={STEPS} current={step} onStep={setStep} />

            <Card>
                {save.isError && <Notice tone="danger" title="Return was not saved" className="mb-4">{apiError(save.error)}</Notice>}

                {step === 0 && (
                    <div className="flex flex-col gap-6">
                        <h2 className="t-h3">Mileage and fuel</h2>
                        <FormGrid>
                            <TextField label="Returned at" type="datetime-local" value={returnedAt} onChange={(e) => setReturnedAt(e.target.value)} />
                            <SelectField
                                label="Return branch (RET-06)"
                                value={returnBranchId || c.return_branch_id || c.pickup_branch_id || ""}
                                onChange={(e) => setReturnBranchId(e.target.value)}
                                options={(branches.data ?? []).map((b) => [b.id, b.name])}
                            />
                        </FormGrid>
                        {late && <Notice tone="warning">Returned after the expected time. Late return is charged beyond the grace period.</Notice>}
                        <Field label="Odometer (km)" required hint={`${startLabel} ${startKm.toLocaleString()} km`}>
                            <Input type="number" inputMode="numeric" min={startKm} value={mileage} onChange={(e) => setMileage(e.target.value)} className="h-14 text-xl tabular" autoFocus />
                        </Field>
                        {mileage !== "" && Number(mileage) >= startKm && (
                            <p className="text-sm text-muted">Driven: <strong className="text-ink tabular">{(Number(mileage) - startKm).toLocaleString()} km</strong>. Excess km is calculated on the final bill.</p>
                        )}
                        <FuelGauge value={fuel} onChange={setFuel} />
                        {startFuel != null && (
                            <p className="-mt-3 text-xs text-muted">
                                {c.return_start_source === "SWAP" ? "Fuel at vehicle swap" : "Handover fuel reading"}: <strong className="text-ink">{startFuel === 0 ? "Empty" : startFuel === 1 ? "Full" : `${Math.round(startFuel * 8)}/8`}</strong>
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
                        <p className="text-sm text-muted">Compare each return angle against the handover photo on the left (RET-02).</p>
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
                                        <PhotoSlots slots={[[k, `Return · ${l}`]]} value={photos} onChange={setPhotos} />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Extra charges</h2>
                        <p className="text-sm text-muted">Late return, excess kilometres and fuel shortage are calculated automatically (RET-03). Add what the system can't see.</p>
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
                        <p className="text-sm text-muted">Damage charges above the company threshold need approval (DMG-05). Record the damage itself in Damage and incidents.</p>
                    </div>
                )}

                {step === 4 && (
                    <div className="flex flex-col gap-4">
                        <h2 className="t-h3">Confirm and build the final bill</h2>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                            <dt className="text-muted">Odometer</dt><dd className="text-right tabular text-ink">{Number(mileage).toLocaleString()} km</dd>
                            <dt className="text-muted">Fuel</dt><dd className="text-right tabular text-ink">{fuel === 0 ? "Empty" : fuel === 1 ? "Full" : `${fuel * 8}/8`}</dd>
                            <dt className="text-muted">Checklist issues</dt><dd className="text-right text-ink">{issues.length}</dd>
                            <dt className="text-muted">Extra charges entered</dt><dd className="text-right tabular text-ink">{money(feeTotal, currency)}</dd>
                        </dl>
                        <SignaturePad value={signature} onChange={setSignature} label="Customer signature (optional)" />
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
                        <Button variant="primary" size="lg" icon={ArrowUUpLeftIcon} loading={save.isPending} onClick={submit}>
                            Receive vehicle
                        </Button>
                    )}
                </div>
            </Card>
        </div>
    );
}
