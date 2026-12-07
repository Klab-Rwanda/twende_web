import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { CheckCircleIcon, PlusIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useCategories, useCustomer, useDrivers, useRatePlans } from "../../hooks/queries.js";
import { useDebounced } from "../../hooks/useDebounced.js";
import { bookingQuote, createBooking, searchAvailability } from "../../api/operations.js";
import { addDays, money, number, toIso, toLocalInput } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { BOOKING_SOURCE, RENTAL_TYPE } from "../../lib/enums.js";
import { bookingSchema, compact } from "../../validations/schemas.js";
import { Badge, Card, PageHeader, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, FormGrid, FormSection, Input, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Notice, Spinner } from "../../components/ui/Feedback.jsx";
import CustomerPicker from "../../components/CustomerPicker.jsx";

function QuotePanel({ quote, discount, deposit, currency }) {
    const { data, isFetching, isError, error } = quote;
    if (isError) return <Notice tone="warning" title="No quote yet">{apiError(error)}</Notice>;
    if (!data) return <p className="text-sm text-muted">Pick a category and dates to see the price.</p>;

    const before = data.rental_charge + data.extras_total;
    const applied = Math.min(Number(discount) || 0, before);
    const subtotal = before - applied;
    const tax = subtotal * data.tax_rate;
    const total = subtotal + tax;
    const rows = [
        [`Rental · ${number(data.duration_days, 1)} days`, data.rental_charge],
        ["Extras", data.extras_total],
        applied > 0 && ["Discount", -applied],
        ["Subtotal", subtotal],
        [`VAT ${Math.round(data.tax_rate * 100)}%`, tax],
    ].filter(Boolean);
    return (
        <div className={isFetching ? "opacity-60" : ""}>
            <dl className="flex flex-col gap-2 text-sm">
                {rows.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4">
                        <dt className="text-muted">{k}</dt>
                        <dd className={`tabular ${v < 0 ? "text-success" : "text-ink"}`}>{money(v, currency)}</dd>
                    </div>
                ))}
            </dl>
            <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                <span className="font-semibold text-ink">Total</span>
                <span className="t-amount text-ink">{money(total, currency)}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted">Deposit to collect</span>
                <span className="font-semibold tabular text-ink">{money(Number(deposit) || 0, currency)}</span>
            </div>
            {applied > 0 && <p className="mt-3 text-xs text-muted">Discounts above your limit go to a manager for approval.</p>}
        </div>
    );
}

function VehicleChooser({ categoryId, branchId, start, end, value, onChange }) {
    const enabled = !!categoryId && !!start && !!end && new Date(end) > new Date(start);
    const params = { category_id: categoryId, branch_id: branchId || undefined, start_datetime: toIso(start), end_datetime: toIso(end) };
    const q = useQuery({ queryKey: ["availability-search", params], queryFn: () => searchAvailability(params), enabled });
    if (!enabled) return <p className="text-sm text-muted">Choose a category and dates to see free vehicles.</p>;
    if (q.isLoading) return <Spinner label="Checking availability" className="py-4" />;
    if (q.isError) return <Notice tone="danger">{apiError(q.error)}</Notice>;
    const list = q.data ?? [];
    const free = list.filter((v) => v.is_available);
    return (
        <div className="flex flex-col gap-2">
            <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${!value ? "border-focus bg-blue-tint" : "border-line"}`}>
                <input type="radio" checked={!value} onChange={() => onChange("")} className="accent-[var(--focus)]" />
                <span className="flex-1">
                    <span className="block font-semibold text-ink">Any vehicle in this category</span>
                    <span className="block text-sm text-muted">Reserve capacity; assign the vehicle at handover. {free.length} free.</span>
                </span>
            </label>
            {list.map((v) => (
                <label
                    key={v.vehicle_id}
                    className={`flex items-center gap-3 rounded-lg border px-4 py-3 ${
                        v.is_available ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    } ${value === v.vehicle_id ? "border-focus bg-blue-tint" : "border-line"}`}
                >
                    <input
                        type="radio"
                        disabled={!v.is_available}
                        checked={value === v.vehicle_id}
                        onChange={() => onChange(v.vehicle_id)}
                        className="accent-[var(--focus)]"
                    />
                    <Plate>{v.plate_number}</Plate>
                    <span className="flex-1 truncate text-sm text-ink">
                        {v.make} {v.model} {v.year}
                    </span>
                    {v.is_available ? (
                        <Badge tone="green" icon={CheckCircleIcon}>Free</Badge>
                    ) : (
                        <Badge tone="danger" icon={WarningIcon}>{v.conflict_reason || "Not free"}</Badge>
                    )}
                </label>
            ))}
            {list.length === 0 && <Notice tone="warning">No vehicles in this category{branchId ? " at this branch" : ""}.</Notice>}
        </div>
    );
}

export default function NewBooking() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const { currency, user, branches: myBranches } = useAuth();
    const branches = useBranches();
    const categories = useCategories();

    const [picked, setCustomer] = useState(undefined);
    const prefillCustomer = useCustomer(params.get("customer"));
    const customer = picked === undefined ? (prefillCustomer.data ?? null) : picked;

    const start = params.get("start") ? new Date(params.get("start")) : (() => {
        const d = new Date();
        d.setMinutes(0, 0, 0);
        d.setHours(d.getHours() + 1);
        return d;
    })();
    const end = params.get("end") ? new Date(params.get("end")) : addDays(start, 3);

    const {
        register,
        handleSubmit,
        control,
        setValue,
        formState: { errors, dirtyFields },
    } = useForm({
        resolver: zodResolver(bookingSchema),
        defaultValues: {
            customer_id: "",
            category_id: params.get("category") ?? "",
            vehicle_id: params.get("vehicle") ?? "",
            rental_type: "SELF_DRIVE",
            pickup_branch_id: user?.home_branch_id ?? myBranches[0]?.id ?? "",
            return_branch_id: "",
            start_datetime: toLocalInput(start),
            end_datetime: toLocalInput(end),
            source: "WALK_IN",
            discount_amount: 0,
            required_deposit: 0,
            notes: "",
            extras: [],
        },
    });
    const extras = useFieldArray({ control, name: "extras" });
    const w = useWatch({ control });

    useEffect(() => {
        if (picked === undefined && prefillCustomer.data) setValue("customer_id", prefillCustomer.data.id);
    }, [picked, prefillCustomer.data, setValue]);


    const plans = useRatePlans({ category_id: w.category_id, active_only: true }, { enabled: !!w.category_id });
    const drivers = useDrivers({ status: "AVAILABLE" }, { enabled: w.rental_type === "CHAUFFEUR" });
    const plan = useMemo(() => {
        const list = plans.data ?? [];
        return list.find((p) => p.vehicle_id && p.vehicle_id === w.vehicle_id) ?? list.find((p) => !p.vehicle_id) ?? list[0];
    }, [plans.data, w.vehicle_id]);
    useEffect(() => {
        if (plan && !dirtyFields.required_deposit) setValue("required_deposit", plan.default_deposit_amount);
    }, [plan, dirtyFields.required_deposit, setValue]);

    const quoteInput = useDebounced(
        JSON.stringify({
            category_id: w.category_id,
            vehicle_id: w.vehicle_id || undefined,
            assigned_driver_id: w.rental_type === "CHAUFFEUR" ? w.assigned_driver_id || undefined : undefined,
            start_datetime: toIso(w.start_datetime),
            end_datetime: toIso(w.end_datetime),
            extras: (w.extras ?? [])
                .filter((e) => e?.name)
                .map((e) => ({ name: e.name, quantity: Number(e.quantity) || 1, unit_price: Number(e.unit_price) || 0, total_price: (Number(e.quantity) || 1) * (Number(e.unit_price) || 0) })),
        }),
        400
    );
    const quoteBody = JSON.parse(quoteInput);
    const quote = useQuery({
        queryKey: ["booking-quote", quoteInput],
        queryFn: () => bookingQuote(quoteBody),
        enabled: !!quoteBody.category_id && !!quoteBody.start_datetime && !!quoteBody.end_datetime && new Date(quoteBody.end_datetime) > new Date(quoteBody.start_datetime),
        retry: false,
        placeholderData: (prev) => prev,
    });

    const save = useApiMutation((d) => createBooking(d), {
        success: (b) => `Booking ${b.booking_number} created`,
        invalidate: ["bookings", "dashboard", "availability-search"],
        onSuccess: (b) => navigate(`/bookings/${b.id}`),
        errorToast: false,
    });

    const submit = (d) =>
        save.mutate(
            compact({
                ...d,
                vehicle_id: d.vehicle_id || undefined,
                assigned_driver_id: d.rental_type === "CHAUFFEUR" ? d.assigned_driver_id || undefined : undefined,
                return_branch_id: d.return_branch_id || undefined,
                rate_plan_id: plan?.id,
                start_datetime: toIso(d.start_datetime),
                end_datetime: toIso(d.end_datetime),
                extras: d.extras.map((e) => ({ ...e, total_price: e.quantity * e.unit_price })),
            })
        );

    const blacklisted = customer?.risk_status === "BLACKLISTED";
    const licenceProblem =
        w.rental_type === "SELF_DRIVE" &&
        customer &&
        (!customer.licence_expiry_date || new Date(customer.licence_expiry_date) < new Date(w.end_datetime));

    const branchOptions = (branches.data ?? []).map((b) => [b.id, b.name]);

    return (
        <form onSubmit={handleSubmit(submit)} noValidate>
            <PageHeader backTo="/bookings" backLabel="Bookings" overline="Bookings" title="New booking" description="Dates, vehicle, customer and extras on one page. The quote updates as you go." />
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="flex flex-col gap-6">
                    {save.isError && <Notice tone="danger" title="The booking was not saved">{apiError(save.error)}</Notice>}

                    <Card>
                        <FormSection title="1. When and where">
                            <FormGrid>
                                <TextField label="Pickup" type="datetime-local" required {...register("start_datetime")} error={errors.start_datetime} />
                                <TextField label="Return" type="datetime-local" required {...register("end_datetime")} error={errors.end_datetime} />
                                <SelectField label="Pickup branch" required placeholder="Choose branch" options={branchOptions} {...register("pickup_branch_id")} error={errors.pickup_branch_id} />
                                <SelectField label="Return branch" placeholder="Same as pickup" options={branchOptions} {...register("return_branch_id")} hint="A different branch adds the one-way fee" />
                                <SelectField label="Rental type" options={RENTAL_TYPE} {...register("rental_type")} />
                                <SelectField label="Source" options={BOOKING_SOURCE} {...register("source")} />
                            </FormGrid>
                        </FormSection>
                    </Card>

                    <Card>
                        <FormSection title="2. Vehicle">
                            <SelectField
                                label="Category"
                                required
                                placeholder="Choose category"
                                options={(categories.data ?? []).map((c) => [c.id, `${c.name} · ${c.vehicle_class === "TRUCK" ? "Truck" : `${c.seats ?? "—"} seats`}`])}
                                {...register("category_id", { onChange: () => setValue("vehicle_id", "") })}
                                error={errors.category_id}
                            />
                            <VehicleChooser
                                categoryId={w.category_id}
                                branchId={w.pickup_branch_id}
                                start={w.start_datetime}
                                end={w.end_datetime}
                                value={w.vehicle_id}
                                onChange={(id) => setValue("vehicle_id", id)}
                            />
                        </FormSection>
                    </Card>

                    <Card>
                        <FormSection title="3. Customer">
                            <CustomerPicker
                                value={customer}
                                error={errors.customer_id}
                                onChange={(c) => {
                                    setCustomer(c);
                                    setValue("customer_id", c?.id ?? "", { shouldValidate: !!c });
                                }}
                            />
                            {licenceProblem && (
                                <Notice tone="warning" title="Licence check">
                                    For self-drive, the licence must be valid until the return date. Update the customer's licence or choose a chauffeur rental.
                                </Notice>
                            )}
                            {w.rental_type === "CHAUFFEUR" && (
                                <SelectField
                                    label="Chauffeur / driver"
                                    placeholder="Assign later at contract / dispatch"
                                    hint="Optional — driver's daily rate is added to the quote."
                                    options={(drivers.data ?? []).map((dr) => [dr.id, `${dr.full_name} · ${money(dr.daily_rate, currency)}/day`])}
                                    {...register("assigned_driver_id")}
                                />
                            )}
                        </FormSection>
                    </Card>

                    <Card>
                        <FormSection title="4. Extras, discount and deposit">
                            <div className="flex flex-col gap-3">
                                {extras.fields.map((f, i) => (
                                    <div key={f.id} className="grid grid-cols-1 items-end gap-2 border-b border-line pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_80px_130px_auto] sm:border-0 sm:pb-0">
                                        <Field label={i === 0 ? "Extra" : undefined}>
                                            <Input placeholder="Child seat, GPS, delivery…" {...register(`extras.${i}.name`)} error={errors.extras?.[i]?.name} />
                                        </Field>
                                        <Field label={i === 0 ? "Qty" : undefined}>
                                            <Input type="number" min="1" {...register(`extras.${i}.quantity`)} />
                                        </Field>
                                        <Field label={i === 0 ? `Price (${currency})` : undefined}>
                                            <Input type="number" min="0" {...register(`extras.${i}.unit_price`)} />
                                        </Field>
                                        <Button size="icon" variant="ghost" aria-label="Remove extra" icon={TrashIcon} onClick={() => extras.remove(i)} />
                                    </div>
                                ))}
                                <div>
                                    <Button size="sm" variant="ghost" icon={PlusIcon} onClick={() => extras.append({ name: "", quantity: 1, unit_price: 0 })}>
                                        Add extra
                                    </Button>
                                </div>
                            </div>
                            <FormGrid>
                                <TextField label={`Discount (${currency})`} type="number" min="0" {...register("discount_amount")} error={errors.discount_amount} />
                                <TextField
                                    label={`Deposit (${currency})`}
                                    type="number"
                                    min="0"
                                    {...register("required_deposit")}
                                    error={errors.required_deposit}
                                    hint={plan ? `Rate plan “${plan.name}” default` : undefined}
                                />
                            </FormGrid>
                            <TextareaField label="Notes" rows={2} {...register("notes")} />
                        </FormSection>
                    </Card>
                </div>

                <aside className="lg:sticky lg:top-24">
                    <Card tone="navy">
                        <h2 className="mb-4 flex items-center gap-2 text-sm font-medium">
                            <span className="size-1.5 rounded-full bg-amber" aria-hidden />
                            Live quote
                        </h2>
                        <QuotePanel quote={quote} discount={w.discount_amount} deposit={w.required_deposit} currency={currency} />
                        {customer && (
                            <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                                <span className="truncate text-ink">{customer.name}</span>
                                <StatusBadge kind="risk" value={customer.risk_status} />
                            </div>
                        )}
                        <Button type="submit" variant="primary" size="lg" className="mt-6 w-full" loading={save.isPending} disabled={blacklisted}>
                            Save booking
                        </Button>
                        <p className="mt-3 text-center text-xs text-muted">The vehicle is locked for this period when you save.</p>
                    </Card>
                </aside>
            </div>
            {quote.data && (
                <div className="sticky bottom-3 z-10 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-md backdrop-blur lg:hidden">
                    <div className="min-w-0">
                        <p className="text-xs text-muted">Estimated total</p>
                        <p className="truncate font-semibold tabular text-ink">
                            {money(
                                Math.max(0, quote.data.rental_charge + quote.data.extras_total - Math.min(Number(w.discount_amount) || 0, quote.data.rental_charge + quote.data.extras_total)) *
                                    (1 + quote.data.tax_rate),
                                currency
                            )}
                        </p>
                    </div>
                    <Button type="submit" variant="primary" loading={save.isPending} disabled={blacklisted}>
                        Save booking
                    </Button>
                </div>
            )}
        </form>
    );
}
