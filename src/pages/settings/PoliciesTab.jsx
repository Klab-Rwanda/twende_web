import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation } from "../../hooks/queries.js";
import * as company from "../../api/company.js";
import { Badge, CardHeader } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox, Input, SelectField, TextareaField } from "../../components/ui/Form.jsx";
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";


const GROUPS = [
    ["Handover and deposits", [
        ["min_handover_photos", "Photos required at handover", "number", "BR-16"],
        ["require_deposit_before_handover", "Deposit must be received before handover (unless on credit)", "bool", "BR-17"],
    ]],
    ["Approvals", [
        ["discount_approval_pct", "Discounts above this % of the rental need a manager", "number", "BR-08"],
        ["refund_approval_threshold", "Refunds above this amount need Finance or a manager", "money", "BR-09"],
        ["damage_charge_approval_threshold", "Damage charges above this amount need approval", "money", "DMG-05"],
    ]],
    ["Bookings and returns", [
        ["turnaround_buffer_minutes", "Turnaround buffer between rentals (minutes)", "number", "BR-02"],
        ["unpaid_hold_hours", "Release unpaid online bookings after (hours, 0 = never)", "number", "RES-09"],
        ["early_return_refund_pct", "Credit for each unused full day on early return (%)", "number", "EXT-04"],
        ["one_way_fee", "Fee for returning to another branch", "money", "RET-06"],
    ]],
    ["Drivers", [
        ["min_driver_age", "Minimum age to drive a rented vehicle", "number", "BR-04"],
        ["max_driving_hours_per_day", "Most hours one driver may be scheduled in a day", "number", "BR-14"],
    ]],
];

export default function PoliciesTab() {
    const { tenantId, can, currency } = useAuth();
    const policies = useQuery({ queryKey: ["policies", tenantId], queryFn: () => company.getPolicies(tenantId), enabled: !!tenantId });
    const tenant = useQuery({ queryKey: ["tenant", tenantId], queryFn: () => company.getTenant(tenantId), enabled: !!tenantId });
    const [draft, setDraft] = useState({});
    const [tplLang, setTplLang] = useState("en");
    const editable = can("tenant.manage");
    const save = useApiMutation(
        () => company.updateTenant(tenantId, { policy_settings: { ...(tenant.data?.policy_settings ?? {}), ...draft } }),
        { success: "Policies saved", invalidate: ["policies", "tenant"], onSuccess: () => setDraft({}) }
    );

    if (policies.isLoading || tenant.isLoading) return <Spinner />;
    if (policies.isError) return <ErrorState error={policies.error} onRetry={policies.refetch} />;
    const value = (key) => (key in draft ? draft[key] : policies.data[key]?.value);
    const set = (key, v) => setDraft((d) => ({ ...d, [key]: v }));
    const dirty = Object.keys(draft).length > 0;

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6">
            <Notice tone="info">These rules are checked by the system on every booking, handover and return. Changes apply from the next action.</Notice>
            {GROUPS.map(([title, rows]) => (
                <section key={title}>
                    <CardHeader title={title} />
                    <ul className="flex flex-col divide-y divide-line">
                        {rows.map(([key, text, kind, ref]) => {
                            const p = policies.data[key];
                            if (!p) return null;
                            return (
                                <li key={key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <div className="min-w-0">
                                        <p className="text-sm text-ink">{text}</p>
                                        <p className="text-xs text-muted">
                                            {ref} · Default {kind === "bool" ? (p.default ? "on" : "off") : `${Number(p.default).toLocaleString()}${kind === "money" ? ` ${currency}` : ""}`}
                                            {p.customised && <Badge tone="blue" className="ml-2">Changed</Badge>}
                                        </p>
                                    </div>
                                    {kind === "bool" ? (
                                        <Checkbox label="" aria-label={text} checked={!!value(key)} disabled={!editable} onChange={(e) => set(key, e.target.checked)} />
                                    ) : (
                                        <Input
                                            aria-label={text}
                                            type="number"
                                            min="0"
                                            className="w-36 text-right"
                                            value={value(key)}
                                            disabled={!editable}
                                            onChange={(e) => set(key, e.target.value === "" ? "" : Number(e.target.value))}
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
            <section>
                <CardHeader title="Contract templates by language (CON-02)" description="Custom legal clauses printed on rental agreement PDFs when a contract has no custom terms." />
                <div className="flex flex-col gap-3">
                    <div className="max-w-xs">
                        <SelectField
                            label="Language"
                            value={tplLang}
                            onChange={(e) => setTplLang(e.target.value)}
                            options={[["en", "English"], ["fr", "Français"], ["rw", "Kinyarwanda"]]}
                        />
                    </div>
                    <TextareaField
                        label="Contract terms and clauses"
                        rows={4}
                        disabled={!editable}
                        placeholder="Leave blank to use Twende's default rental agreement clauses…"
                        value={(draft.contract_templates ?? policies.data?.contract_templates?.value ?? {})[tplLang] ?? ""}
                        onChange={(e) => {
                            const cur = { ...(policies.data?.contract_templates?.value ?? {}), ...(draft.contract_templates ?? {}) };
                            set("contract_templates", { ...cur, [tplLang]: e.target.value });
                        }}
                    />
                </div>
            </section>
            {editable && (
                <div className="flex justify-end gap-2 border-t border-line pt-4">
                    <Button variant="ghost" disabled={!dirty} onClick={() => setDraft({})}>Discard</Button>
                    <Button variant="primary" disabled={!dirty || Object.values(draft).some((v) => v === "")} loading={save.isPending} onClick={() => save.mutate()}>Save policies</Button>
                </div>
            )}
        </div>
    );
}
