import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CalculatorIcon, PencilSimpleIcon, PlusIcon, TagIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCategories, useLookup, useRatePlans, useVehicles } from "../../hooks/queries.js";
import { calculateQuote, createRatePlan, updateRatePlan } from "../../api/rates.js";
import { label, money, toIso, toLocalInput, addDays } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { FUEL_POLICY } from "../../lib/enums.js";
import { compact, ratePlanSchema } from "../../validations/schemas.js";
import { Badge, Card, Money, PageHeader, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, FormSection, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";
import PriceRules from "./PriceRules.jsx";

function PlanModal({ plan, categories, vehicles, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(ratePlanSchema),
        defaultValues: plan
            ? Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, v ?? ""]))
            : {
                  name: "",
                  category_id: "",
                  vehicle_id: "",
                  currency,
                  hourly_rate: "",
                  daily_rate: "",
                  weekly_rate: "",
                  monthly_rate: "",
                  included_km_per_day: 200,
                  excess_km_rate: 150,
                  fuel_policy: "FULL_TO_FULL",
                  refuel_surcharge_fee: 5000,
                  grace_period_minutes: 60,
                  default_deposit_amount: 0,
                  is_active: true,
              },
    });
    const categoryId = useWatch({ control, name: "category_id" });
    const save = useApiMutation(
        (d, tenantId) => {
            const body = compact({ ...d, vehicle_id: d.vehicle_id || undefined });
            return plan ? updateRatePlan(tenantId, plan.id, body) : createRatePlan(tenantId, body);
        },
        { success: "Rate plan saved", invalidate: ["rate-plans"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={plan ? "Edit rate plan" : "New rate plan"}
            description="The engine combines month, week, day and hour, and never charges more for 6 days than for a week."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save rate plan</Button>
                </>
            }
        >
            <div className="flex flex-col gap-6">
                <FormGrid>
                    <TextField label="Name" required placeholder="SUV standard 2026" {...register("name")} error={errors.name} />
                    <SelectField label="Category" required placeholder="Choose category" options={categories.map((c) => [c.id, c.name])} {...register("category_id")} error={errors.category_id} />
                    <SelectField
                        label="Specific vehicle"
                        placeholder="All vehicles in the category"
                        options={vehicles.filter((v) => v.category_id === categoryId).map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])}
                        {...register("vehicle_id")}
                    />
                    <TextField label="Currency" {...register("currency")} />
                </FormGrid>
                <FormSection title="Rates">
                    <FormGrid cols={4}>
                        <TextField label="Hourly" type="number" min="0" {...register("hourly_rate")} />
                        <TextField label="Daily" type="number" min="0" required {...register("daily_rate")} error={errors.daily_rate} />
                        <TextField label="Weekly" type="number" min="0" required {...register("weekly_rate")} error={errors.weekly_rate} />
                        <TextField label="Monthly (30 days)" type="number" min="0" required {...register("monthly_rate")} error={errors.monthly_rate} />
                    </FormGrid>
                </FormSection>
                <FormSection title="Mileage, fuel and deposit">
                    <FormGrid cols={3}>
                        <TextField label="Included km per day" type="number" min="0" hint="0 = unlimited" {...register("included_km_per_day")} />
                        <TextField label={`Excess per km (${currency})`} type="number" min="0" {...register("excess_km_rate")} />
                        <SelectField label="Fuel policy" options={FUEL_POLICY} {...register("fuel_policy")} />
                        <TextField label={`Refuel fee (${currency})`} type="number" min="0" {...register("refuel_surcharge_fee")} />
                        <TextField label="Grace period (minutes)" type="number" min="0" {...register("grace_period_minutes")} />
                        <TextField label={`Default deposit (${currency})`} type="number" min="0" {...register("default_deposit_amount")} />
                    </FormGrid>
                </FormSection>
                <Checkbox label="Active" {...register("is_active")} />
            </div>
        </Modal>
    );
}

function QuoteCalculator({ categories }) {
    const { tenantId, currency } = useAuth();
    const [initialWindow] = useState(() => {
        const d = new Date();
        d.setMinutes(0, 0, 0);
        return { start: toLocalInput(d), end: toLocalInput(addDays(d, 10)) };
    });
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm({
        defaultValues: { category_id: "", start: initialWindow.start, end: initialWindow.end, discount_pct: 0 },
    });
    const quote = useMutation({
        mutationFn: (d) => calculateQuote(tenantId, { category_id: d.category_id, start_datetime: toIso(d.start), end_datetime: toIso(d.end), discount_pct: Number(d.discount_pct) || 0 }),
    });
    const q = quote.data;
    const onSubmit = (d) => {
        if (new Date(d.end) <= new Date(d.start)) {
            setError("end", { message: "Return must be after pickup" });
            return;
        }
        quote.mutate(d);
    };
    return (
        <div className="grid gap-6 p-4 md:p-6 lg:grid-cols-2">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                <SelectField
                    label="Category"
                    required
                    placeholder="Choose category"
                    options={categories.map((c) => [c.id, c.name])}
                    {...register("category_id", { required: "Choose a category" })}
                    error={errors.category_id}
                />
                <FormGrid>
                    <TextField label="From" type="datetime-local" required {...register("start", { required: "Pick the start time" })} error={errors.start} />
                    <TextField label="To" type="datetime-local" required {...register("end", { required: "Pick the end time" })} error={errors.end} />
                </FormGrid>
                <TextField label="Discount %" type="number" min="0" max="100" {...register("discount_pct")} />
                <div>
                    <Button type="submit" variant="secondary" icon={CalculatorIcon} loading={quote.isPending}>Calculate</Button>
                </div>
            </form>
            <div>
                {quote.isError && <Notice tone="danger">{apiError(quote.error)}</Notice>}
                {!q && !quote.isError && <p className="text-sm text-muted">The best combination of rates appears here, with any caps applied.</p>}
                {q && (
                    <Card className="bg-sunken shadow-none">
                        <p className="text-sm text-muted">{q.duration_days} days {q.duration_hours % 24 ? `${q.duration_hours % 24} h` : ""}</p>
                        <ul className="mt-3 flex flex-col gap-2 text-sm">
                            {q.breakdown.map((b, i) => (
                                <li key={i} className="flex justify-between gap-4">
                                    <span className="text-ink">
                                        {b.units} × {label(b.unit_type)} at {money(b.unit_rate, q.currency)}
                                        {b.applied_capping && <Badge tone="green" className="ml-2">Capped</Badge>}
                                        {b.capping_description && <span className="block text-xs text-muted">{b.capping_description}</span>}
                                    </span>
                                    <span className="tabular text-ink">{money(b.subtotal, q.currency)}</span>
                                </li>
                            ))}
                        </ul>
                        <dl className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
                            {[
                                ["Rental", q.rental_charge],
                                ["Discount", -q.discount_amount],
                                [`VAT ${Math.round(q.tax_rate * 100)}%`, q.tax_amount],
                            ].map(([k, v]) => (
                                <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="tabular">{money(v, q.currency)}</dd></div>
                            ))}
                        </dl>
                        <div className="mt-3 flex justify-between border-t border-line pt-3">
                            <span className="font-semibold">Total</span>
                            <span className="t-amount">{money(q.total_quote, q.currency || currency)}</span>
                        </div>
                        <p className="mt-2 text-sm text-muted">
                            Deposit {money(q.required_deposit, q.currency)} · {q.included_km_total ? `${q.included_km_total.toLocaleString()} km included, then ${money(q.excess_km_rate, q.currency)}/km` : "Unlimited km"}
                        </p>
                    </Card>
                )}
            </div>
        </div>
    );
}

export default function Rates() {
    const { can } = useAuth();
    const [tab, setTab] = useState("plans");
    const [modal, setModal] = useState(null);
    const plans = useRatePlans();
    const categories = useCategories();
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const categoryById = useLookup(categories.data);
    const vehicleById = useLookup(vehicles.data);
    const canManage = can("rate.manage");

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Rates"
                description="Rate plans per category or vehicle. Rates are settings, never hard-coded."
                actions={canManage && <Button variant="primary" icon={PlusIcon} onClick={() => setModal({ plan: null })}>New rate plan</Button>}
            />
            <SummaryStrip
                loading={plans.isLoading}
                items={[
                    ["Rate plans", (plans.data ?? []).length],
                    ["Active", (plans.data ?? []).filter((p) => p.is_active).length],
                    ["Vehicle-specific", (plans.data ?? []).filter((p) => p.vehicle_id).length],
                    ["Categories covered", new Set((plans.data ?? []).map((p) => p.category_id).filter(Boolean)).size],
                ]}
            />
            <Card padded={false}>
                <Tabs className="px-2" value={tab} onChange={setTab} tabs={[["plans", "Rate plans"], ["rules", "Weekend, season & holiday"], ["calc", "Quote calculator"]]} />
                {tab === "rules" ? (
                    <PriceRules categories={categories.data ?? []} />
                ) : tab === "plans" ? (
                    <DataTable
                        query={plans}
                        empty={<EmptyState icon={TagIcon} title="No rate plans" description="Bookings need a rate plan for their category." />}
                        columns={[
                            { key: "n", header: "Plan", cell: (p) => <span className="font-semibold">{p.name}</span> },
                            { key: "c", header: "Applies to", cell: (p) => (p.vehicle_id ? vehicleById.get(p.vehicle_id)?.plate_number ?? "Vehicle" : categoryById.get(p.category_id)?.name ?? "—") },
                            { key: "d", header: "Day", align: "right", cell: (p) => <Money value={p.daily_rate} currency={p.currency} /> },
                            { key: "w", header: "Week", align: "right", cell: (p) => <Money value={p.weekly_rate} currency={p.currency} />, hideOnMobile: true },
                            { key: "m", header: "Month", align: "right", cell: (p) => <Money value={p.monthly_rate} currency={p.currency} />, hideOnMobile: true },
                            { key: "k", header: "Km / day", align: "right", cell: (p) => (p.included_km_per_day ? p.included_km_per_day : "Unlimited"), hideOnMobile: true },
                            { key: "f", header: "Fuel", cell: (p) => label(p.fuel_policy), hideOnMobile: true },
                            { key: "a", header: "Status", cell: (p) => (p.is_active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>) },
                            { key: "e", header: "", align: "right", cell: (p) => canManage && <IconButton label="Edit plan" icon={PencilSimpleIcon} onClick={() => setModal({ plan: p })} /> },
                        ]}
                    />
                ) : (
                    <QuoteCalculator categories={categories.data ?? []} />
                )}
            </Card>
            {modal && <PlanModal plan={modal.plan} categories={categories.data ?? []} vehicles={vehicles.data ?? []} open onClose={() => setModal(null)} />}
        </>
    );
}
