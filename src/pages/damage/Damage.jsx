import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, ShieldCheckIcon, WarningIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import {
    useApiMutation,
    useContracts,
    useDamages,
    useDrivers,
    useIncidents,
    useInsuranceClaims,
    useInsurancePolicies,
    useLookup,
    useVehicles,
} from "../../hooks/queries.js";
import {
    createDamage,
    createIncident,
    createInsuranceClaim,
    createInsurancePolicy,
    updateDamage,
    updateInsuranceClaim,
} from "../../api/operations.js";
import { fmtDate, label, toDateInput } from "../../lib/format.js";
import { CLAIM_STATUS, DAMAGE_LIABILITY, DAMAGE_SEVERITY, DAMAGE_STATUS, DAMAGE_TYPE, INCIDENT_TYPE } from "../../lib/enums.js";
import { compact, damageSchema, incidentSchema } from "../../validations/schemas.js";
import { Card, Money, Mono, PageHeader, Plate, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";
import { FileUpload, PhotoList } from "../../components/Capture.jsx";

function DamageModal({ vehicles, contracts, open, onClose }) {
    const { currency } = useAuth();
    const [photos, setPhotos] = useState([]);
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(damageSchema),
        defaultValues: { vehicle_id: "", contract_id: "", discovery_date: toDateInput(new Date()), damage_type: "SCRATCH", location_on_vehicle: "", severity: "LOW", estimated_repair_cost: 0, liability: "UNRESOLVED" },
    });
    const vehicleId = useWatch({ control, name: "vehicle_id" });
    const save = useApiMutation(
        (d) => {
            const contract = contracts.find((c) => c.id === d.contract_id);
            return createDamage(compact({ ...d, customer_id: contract?.customer_id, photos }));
        },
        { success: "Damage recorded", invalidate: ["damages"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="Record damage"
            description="Charging a customer above the threshold needs approval."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Record damage</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Vehicle" required placeholder="Choose vehicle" options={vehicles.map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])} {...register("vehicle_id")} error={errors.vehicle_id} />
                    <SelectField label="Rental" placeholder="Not linked to a rental" options={contracts.filter((c) => !vehicleId || c.vehicle_id === vehicleId).map((c) => [c.id, c.contract_number])} {...register("contract_id")} />
                    <SelectField label="Type" options={DAMAGE_TYPE} {...register("damage_type")} />
                    <TextField label="Where on the vehicle" required placeholder="Rear bumper, left" {...register("location_on_vehicle")} error={errors.location_on_vehicle} />
                    <SelectField label="Severity" options={DAMAGE_SEVERITY} {...register("severity")} />
                    <SelectField label="Liability" options={DAMAGE_LIABILITY} {...register("liability")} />
                    <TextField label="Discovered" type="date" {...register("discovery_date")} />
                    <TextField label={`Estimated repair (${currency})`} type="number" min="0" {...register("estimated_repair_cost")} />
                </FormGrid>
                <div>
                    <p className="mb-2 text-sm font-semibold text-ink">Photos</p>
                    <PhotoList value={photos} onChange={setPhotos} />
                </div>
            </div>
        </Modal>
    );
}

function IncidentModal({ vehicles, contracts, drivers, open, onClose }) {
    const { currency } = useAuth();
    const [evidence, setEvidence] = useState(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(incidentSchema),
        defaultValues: { vehicle_id: "", incident_type: "TRAFFIC_VIOLATION", incident_date: toDateInput(new Date()), location: "", contract_id: "", driver_id: "", police_report_number: "", fine_amount: 0, is_recharged_to_customer: true, resolution_notes: "" },
    });
    const save = useApiMutation((d) => createIncident(compact({ ...d, evidence_url: evidence ?? undefined })), {
        success: (i) => `Incident ${i.incident_number} opened`,
        invalidate: ["incidents", "vehicles", "dashboard"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="Report an incident"
            description="Accidents, fines, theft, breakdowns and complaints. Fines are matched to the rental active at the time."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Report incident</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Vehicle" required placeholder="Choose vehicle" options={vehicles.map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])} {...register("vehicle_id")} error={errors.vehicle_id} />
                    <SelectField label="Type" options={INCIDENT_TYPE} {...register("incident_type")} />
                    <TextField label="Date" type="date" {...register("incident_date")} />
                    <TextField label="Location" required {...register("location")} error={errors.location} />
                    <SelectField label="Rental" placeholder="Not linked" options={contracts.map((c) => [c.id, c.contract_number])} {...register("contract_id")} />
                    <SelectField label="Driver" placeholder="Not linked" options={drivers.map((d) => [d.id, d.full_name])} {...register("driver_id")} />
                    <TextField label="Police report no." {...register("police_report_number")} />
                    <TextField label={`Fine / financial impact (${currency})`} type="number" min="0" {...register("fine_amount")} />
                </FormGrid>
                <Checkbox label="Recharge to the customer" {...register("is_recharged_to_customer")} />
                <TextareaField label="Notes" rows={2} {...register("resolution_notes")} />
                <div>
                    <p className="mb-1.5 text-sm font-semibold text-ink">Evidence</p>
                    <FileUpload value={evidence} onChange={setEvidence} label="Photo or PDF" />
                </div>
            </div>
        </Modal>
    );
}

function ReviewDamageModal({ damage, vehicle, onFileClaim, onClose }) {
    const { currency } = useAuth();
    const [status, setStatus] = useState(damage.status);
    const [actual, setActual] = useState(String(damage.actual_repair_cost ?? damage.estimated_repair_cost ?? 0));
    const [liability, setLiability] = useState(damage.liability);
    const save = useApiMutation(
        () => updateDamage(damage.id, { status, actual_repair_cost: Number(actual) || 0, liability }),
        { success: "Damage case updated", invalidate: ["damages"], onSuccess: onClose }
    );
    return (
        <Modal
            open
            onClose={onClose}
            title="Review damage case"
            description={`${vehicle?.plate_number ?? "Vehicle"} · ${label(damage.damage_type)} (${damage.location_on_vehicle})`}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    {damage.status !== "CLOSED" && (
                        <Button variant="secondary" icon={ShieldCheckIcon} onClick={onFileClaim}>
                            File insurance claim
                        </Button>
                    )}
                    <Button variant="primary" loading={save.isPending} disabled={damage.status === "CLOSED"} onClick={() => save.mutate()}>
                        Save changes
                    </Button>
                </>
            }
        >
            <FormGrid>
                <SelectField label="Status" options={DAMAGE_STATUS} value={status} onChange={(e) => setStatus(e.target.value)} disabled={damage.status === "CLOSED"} />
                <SelectField label="Liability" options={DAMAGE_LIABILITY} value={liability} onChange={(e) => setLiability(e.target.value)} disabled={damage.status === "CLOSED"} />
                <TextField label={`Actual repair cost (${currency})`} type="number" min="0" value={actual} onChange={(e) => setActual(e.target.value)} disabled={damage.status === "CLOSED"} />
            </FormGrid>
        </Modal>
    );
}

function InsuranceClaimModal({ policies, vehicles, damages, initialDamage, onClose }) {
    const { currency } = useAuth();
    const [addingPolicy, setAddingPolicy] = useState(policies.length === 0);
    const [policyId, setPolicyId] = useState(() => {
        if (initialDamage) return policies.find((p) => p.vehicle_id === initialDamage.vehicle_id)?.id ?? "";
        return policies[0]?.id ?? "";
    });
    const [damageId, setDamageId] = useState(initialDamage?.id ?? "");
    const [claimNumber, setClaimNumber] = useState("");
    const [amountClaimed, setAmountClaimed] = useState(String(initialDamage?.actual_repair_cost || initialDamage?.estimated_repair_cost || 0));
    const [claimDate, setClaimDate] = useState(toDateInput(new Date()));
    const [notes, setNotes] = useState("");

    const [newPolicy, setNewPolicy] = useState(() => {
        const now = new Date();
        return {
            vehicle_id: initialDamage?.vehicle_id ?? vehicles[0]?.id ?? "",
            insurer_name: "",
            policy_number: "",
            cover_type: "COMPREHENSIVE",
            premium_amount: "0",
            start_date: toDateInput(now),
            expiry_date: toDateInput(new Date(now.getTime() + 365 * 86400000)),
        };
    });

    const vehicleById = useLookup(vehicles);
    const savePolicy = useApiMutation(
        () => createInsurancePolicy({ ...newPolicy, premium_amount: Number(newPolicy.premium_amount) || 0 }),
        {
            success: "Insurance policy added",
            invalidate: ["insurance-policies"],
            onSuccess: (p) => {
                setPolicyId(p.id);
                setAddingPolicy(false);
            },
        }
    );
    const saveClaim = useApiMutation(
        () =>
            createInsuranceClaim(
                compact({
                    policy_id: policyId,
                    damage_record_id: damageId || undefined,
                    claim_number: claimNumber.trim() || undefined,
                    amount_claimed: Number(amountClaimed) || 0,
                    claim_date: claimDate,
                    notes: notes.trim() || undefined,
                })
            ),
        { success: (c) => `Claim ${c.claim_number} submitted`, invalidate: ["insurance-claims", "damages"], onSuccess: onClose }
    );

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title="File insurance claim"
            description="Link an insurer policy and damage case to track claim review and settlement."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    {!addingPolicy && (
                        <Button variant="primary" loading={saveClaim.isPending} disabled={!policyId} onClick={() => saveClaim.mutate()}>
                            Submit claim
                        </Button>
                    )}
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {addingPolicy ? (
                    <div className="flex flex-col gap-3 rounded-xl border border-line bg-sunken/40 p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-ink">New vehicle insurance policy</p>
                            {policies.length > 0 && (
                                <Button size="sm" variant="ghost" onClick={() => setAddingPolicy(false)}>Use existing policy</Button>
                            )}
                        </div>
                        <FormGrid>
                            <SelectField
                                label="Vehicle"
                                required
                                options={vehicles.map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])}
                                value={newPolicy.vehicle_id}
                                onChange={(e) => setNewPolicy({ ...newPolicy, vehicle_id: e.target.value })}
                            />
                            <TextField label="Insurer name" required placeholder="Radiant / Prime / Sonarwa" value={newPolicy.insurer_name} onChange={(e) => setNewPolicy({ ...newPolicy, insurer_name: e.target.value })} />
                            <TextField label="Policy number" required placeholder="POL-2026-001" value={newPolicy.policy_number} onChange={(e) => setNewPolicy({ ...newPolicy, policy_number: e.target.value })} />
                            <TextField label="Cover type" value={newPolicy.cover_type} onChange={(e) => setNewPolicy({ ...newPolicy, cover_type: e.target.value })} />
                            <TextField label="Start date" type="date" value={newPolicy.start_date} onChange={(e) => setNewPolicy({ ...newPolicy, start_date: e.target.value })} />
                            <TextField label="Expiry date" type="date" value={newPolicy.expiry_date} onChange={(e) => setNewPolicy({ ...newPolicy, expiry_date: e.target.value })} />
                        </FormGrid>
                        <div className="flex justify-end">
                            <Button variant="secondary" loading={savePolicy.isPending} disabled={!newPolicy.vehicle_id || !newPolicy.insurer_name || !newPolicy.policy_number} onClick={() => savePolicy.mutate()}>
                                Save policy
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <SelectField
                                    label="Insurance policy"
                                    required
                                    placeholder="Choose policy"
                                    options={policies.map((p) => [
                                        p.id,
                                        `${vehicleById.get(p.vehicle_id)?.plate_number ?? "Vehicle"} · ${p.insurer_name} (${p.policy_number})`,
                                    ])}
                                    value={policyId}
                                    onChange={(e) => setPolicyId(e.target.value)}
                                />
                            </div>
                            <Button variant="secondary" onClick={() => setAddingPolicy(true)}>New policy</Button>
                        </div>
                        <FormGrid>
                            <SelectField
                                label="Damage record"
                                placeholder="Optional — link a damage case"
                                options={damages.map((d) => [
                                    d.id,
                                    `${vehicleById.get(d.vehicle_id)?.plate_number ?? "Vehicle"} · ${label(d.damage_type)} (${d.location_on_vehicle})`,
                                ])}
                                value={damageId}
                                onChange={(e) => setDamageId(e.target.value)}
                            />
                            <TextField label="Claim number" placeholder="Auto-generated if blank" value={claimNumber} onChange={(e) => setClaimNumber(e.target.value)} />
                            <TextField label={`Amount claimed (${currency})`} type="number" min="0" required value={amountClaimed} onChange={(e) => setAmountClaimed(e.target.value)} />
                            <TextField label="Claim date" type="date" required value={claimDate} onChange={(e) => setClaimDate(e.target.value)} />
                        </FormGrid>
                        <TextareaField label="Claim notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Assessor reference, garage quote, police report…" />
                    </>
                )}
            </div>
        </Modal>
    );
}

function ReviewClaimModal({ claim, policy, vehicle, onClose }) {
    const { currency } = useAuth();
    const [status, setStatus] = useState(claim.status);
    const [approved, setApproved] = useState(String(claim.amount_approved ?? 0));
    const [notes, setNotes] = useState(claim.notes ?? "");
    const save = useApiMutation(
        () => updateInsuranceClaim(claim.id, { status, amount_approved: Number(approved) || 0, notes: notes.trim() || null }),
        { success: "Insurance claim updated", invalidate: ["insurance-claims", "damages"], onSuccess: onClose }
    );
    return (
        <Modal
            open
            onClose={onClose}
            title={`Claim ${claim.claim_number}`}
            description={`${vehicle?.plate_number ?? "Vehicle"} · ${policy ? `${policy.insurer_name} (${policy.policy_number})` : ""}`}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} disabled={claim.status === "SETTLED"} onClick={() => save.mutate()}>
                        Update claim
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Claim status" options={CLAIM_STATUS} value={status} onChange={(e) => setStatus(e.target.value)} disabled={claim.status === "SETTLED"} />
                    <TextField label={`Amount approved (${currency})`} type="number" min="0" value={approved} onChange={(e) => setApproved(e.target.value)} disabled={claim.status === "SETTLED"} />
                </FormGrid>
                <TextareaField label="Assessor / settlement notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={claim.status === "SETTLED"} />
            </div>
        </Modal>
    );
}

export default function Damage() {
    const { can } = useAuth();
    const [tab, setTab] = useState("damage");
    const [modal, setModal] = useState(null);
    const [selectedDamage, setSelectedDamage] = useState(null);
    const [selectedClaim, setSelectedClaim] = useState(null);
    const damages = useDamages();
    const incidents = useIncidents();
    const claims = useInsuranceClaims();
    const policies = useInsurancePolicies();
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const contracts = useContracts({}, { enabled: can("contract.view") });
    const drivers = useDrivers({}, { enabled: can("driver.view") });
    const vehicleById = useLookup(vehicles.data);
    const contractById = useLookup(contracts.data);
    const policyById = useLookup(policies.data);
    const damageById = useLookup(damages.data);
    const plate = (id) => (vehicleById.get(id) ? <Plate>{vehicleById.get(id).plate_number}</Plate> : "—");
    const openClaims = (claims.data ?? []).filter((c) => !["SETTLED", "REJECTED"].includes(c.status));

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Damage, incidents and insurance"
                description="Every scratch, accident, fine and insurance claim, linked to the vehicle and rental."
                actions={
                    <>
                        {can("incident.report") && <Button icon={WarningIcon} onClick={() => setModal("incident")}>Report incident</Button>}
                        {can("damage.create") && <Button icon={ShieldCheckIcon} onClick={() => { setSelectedDamage(null); setModal("claim"); }}>File claim</Button>}
                        {can("damage.create") && <Button variant="primary" icon={PlusIcon} onClick={() => setModal("damage")}>Record damage</Button>}
                    </>
                }
            />
            <SummaryStrip
                loading={damages.isLoading}
                items={[
                    ["Damage records", (damages.data ?? []).length],
                    ["Still open", (damages.data ?? []).filter((d) => !["REPAIRED", "CLOSED", "CUSTOMER_CHARGED"].includes(d.status)).length],
                    [
                        "Estimated repairs open",
                        <Money
                            key="r"
                            value={(damages.data ?? [])
                                .filter((d) => !["REPAIRED", "CLOSED", "CUSTOMER_CHARGED"].includes(d.status))
                                .reduce((s, d) => s + Number(d.estimated_repair_cost || 0), 0)}
                        />,
                    ],
                    ["Open claims", openClaims.length],
                    ["Incidents", (incidents.data ?? []).length],
                ]}
            />
            <Card padded={false}>
                <Tabs
                    className="px-2"
                    value={tab}
                    onChange={setTab}
                    tabs={[
                        ["damage", "Damage", damages.data?.length],
                        ["claims", "Insurance claims", claims.data?.length],
                        ["incidents", "Incidents", incidents.data?.length],
                    ]}
                />
                {tab === "damage" ? (
                    <DataTable
                        query={damages}
                        empty={<EmptyState title="No damage recorded" />}
                        onRowClick={can("damage.update") ? (d) => { setSelectedDamage(d); setModal("review-damage"); } : undefined}
                        columns={[
                            { key: "v", header: "Vehicle", cell: (d) => plate(d.vehicle_id) },
                            { key: "t", header: "Damage", cell: (d) => `${label(d.damage_type)} · ${d.location_on_vehicle}` },
                            { key: "c", header: "Rental", cell: (d) => (d.contract_id ? <Mono>{contractById.get(d.contract_id)?.contract_number ?? "Linked"}</Mono> : "—"), hideOnMobile: true },
                            { key: "d", header: "Found", cell: (d) => fmtDate(d.discovery_date), hideOnMobile: true },
                            { key: "s", header: "Severity", cell: (d) => <StatusBadge kind="severity" value={d.severity} /> },
                            { key: "l", header: "Liability", cell: (d) => label(d.liability), hideOnMobile: true },
                            { key: "e", header: "Estimate", align: "right", cell: (d) => <Money value={d.estimated_repair_cost} /> },
                            { key: "p", header: "Photos", align: "right", cell: (d) => d.photos.length, hideOnMobile: true },
                            { key: "st", header: "Status", cell: (d) => <StatusBadge kind="damage" value={d.status} /> },
                        ]}
                    />
                ) : tab === "claims" ? (
                    <DataTable
                        query={claims}
                        empty={<EmptyState icon={ShieldCheckIcon} title="No insurance claims" description="File a claim from here or by clicking any damage case." />}
                        onRowClick={can("damage.update") ? (c) => { setSelectedClaim(c); setModal("review-claim"); } : undefined}
                        columns={[
                            { key: "n", header: "Claim", cell: (c) => <Mono>{c.claim_number}</Mono> },
                            { key: "v", header: "Vehicle", cell: (c) => plate(policyById.get(c.policy_id)?.vehicle_id) },
                            {
                                key: "p",
                                header: "Policy",
                                cell: (c) => {
                                    const p = policyById.get(c.policy_id);
                                    return p ? `${p.insurer_name} · ${p.policy_number}` : "—";
                                },
                                hideOnMobile: true,
                            },
                            {
                                key: "dmg",
                                header: "Damage",
                                cell: (c) => {
                                    const d = damageById.get(c.damage_record_id);
                                    return d ? `${label(d.damage_type)} · ${d.location_on_vehicle}` : "—";
                                },
                                hideOnMobile: true,
                            },
                            { key: "dt", header: "Filed", cell: (c) => fmtDate(c.claim_date), hideOnMobile: true },
                            { key: "ac", header: "Claimed", align: "right", cell: (c) => <Money value={c.amount_claimed} /> },
                            { key: "aa", header: "Approved", align: "right", cell: (c) => <Money value={c.amount_approved} />, hideOnMobile: true },
                            { key: "st", header: "Status", cell: (c) => <StatusBadge kind="claim" value={c.status} /> },
                        ]}
                    />
                ) : (
                    <DataTable
                        query={incidents}
                        empty={<EmptyState title="No incidents" />}
                        columns={[
                            { key: "n", header: "Incident", cell: (i) => <Mono>{i.incident_number}</Mono> },
                            { key: "v", header: "Vehicle", cell: (i) => plate(i.vehicle_id) },
                            { key: "t", header: "Type", cell: (i) => label(i.incident_type) },
                            { key: "d", header: "Date", cell: (i) => fmtDate(i.incident_date) },
                            { key: "l", header: "Location", cell: (i) => i.location, hideOnMobile: true },
                            { key: "f", header: "Fine / impact", align: "right", cell: (i) => <Money value={i.fine_amount} /> },
                            { key: "r", header: "Recharged", cell: (i) => (i.is_recharged_to_customer ? "Yes" : "No"), hideOnMobile: true },
                            { key: "st", header: "Status", cell: (i) => <StatusBadge kind="incident" value={i.status} /> },
                        ]}
                    />
                )}
            </Card>
            {modal === "damage" && <DamageModal vehicles={vehicles.data ?? []} contracts={contracts.data ?? []} open onClose={() => setModal(null)} />}
            {modal === "incident" && <IncidentModal vehicles={vehicles.data ?? []} contracts={contracts.data ?? []} drivers={drivers.data ?? []} open onClose={() => setModal(null)} />}
            {modal === "review-damage" && selectedDamage && (
                <ReviewDamageModal
                    damage={selectedDamage}
                    vehicle={vehicleById.get(selectedDamage.vehicle_id)}
                    onFileClaim={() => setModal("claim")}
                    onClose={() => { setSelectedDamage(null); setModal(null); }}
                />
            )}
            {modal === "claim" && (
                <InsuranceClaimModal
                    policies={policies.data ?? []}
                    vehicles={vehicles.data ?? []}
                    damages={damages.data ?? []}
                    initialDamage={selectedDamage}
                    onClose={() => { setSelectedDamage(null); setModal(null); }}
                />
            )}
            {modal === "review-claim" && selectedClaim && (
                <ReviewClaimModal
                    claim={selectedClaim}
                    policy={policyById.get(selectedClaim.policy_id)}
                    vehicle={vehicleById.get(policyById.get(selectedClaim.policy_id)?.vehicle_id)}
                    onClose={() => { setSelectedClaim(null); setModal(null); }}
                />
            )}
        </>
    );
}
