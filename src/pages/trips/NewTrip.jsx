import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCategories, useContracts, useCustomers, useDrivers, useLookup, useVehicles } from "../../hooks/queries.js";
import { createTrip } from "../../api/operations.js";
import { addDays, toIso, toLocalInput } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { CARGO_TYPE } from "../../lib/enums.js";
import { compact, tripSchema } from "../../validations/schemas.js";
import { Card, PageHeader } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, FormGrid, FormSection, Input, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import CustomerPicker from "../../components/CustomerPicker.jsx";

export default function NewTrip() {
    const navigate = useNavigate();
    const { currency } = useAuth();
    const vehicles = useVehicles();
    const categories = useCategories();
    const drivers = useDrivers();
    const contracts = useContracts();
    const customers = useCustomers();
    const categoryById = useLookup(categories.data);
    const customerById = useLookup(customers.data);
    const [customer, setCustomer] = useState(null);
    const [contractId, setContractId] = useState("");
    const [pricingBasis, setPricingBasis] = useState("TRIP");
    const [unitRate, setUnitRate] = useState("");
    const [distanceKm, setDistanceKm] = useState("");

    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 2);
    const {
        register,
        handleSubmit,
        control,
        setValue,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(tripSchema),
        defaultValues: {
            truck_id: "",
            trailer_id: "",
            driver_id: "",
            customer_id: "",
            origin: "",
            destination: "",
            cargo_type: "GENERAL",
            cargo_weight_tonnes: "",
            revenue: "",
            planned_start: toLocalInput(start),
            planned_end: toLocalInput(addDays(start, 1)),
            stops: [],
        },
    });
    const stops = useFieldArray({ control, name: "stops" });
    const w = useWatch({ control });

    const trucks = (vehicles.data ?? []).filter((v) => categoryById.get(v.category_id)?.vehicle_class === "TRUCK");
    const truck = trucks.find((t) => t.id === w.truck_id);
    const payload = truck ? categoryById.get(truck.category_id)?.payload_capacity_tonnes : null;
    const overweight = payload && Number(w.cargo_weight_tonnes) > Number(payload);

    const tripDays = Math.max(
        1,
        Math.ceil((new Date(w.planned_end || start).getTime() - new Date(w.planned_start || start).getTime()) / 86400000) || 1
    );

    const recomputeQuote = (basis, rateVal, distVal, weightVal = w.cargo_weight_tonnes) => {
        const rate = Number(rateVal) || 0;
        if (!rate) return;
        let total = rate;
        if (basis === "DAY") total = rate * tripDays;
        else if (basis === "KM") total = rate * (Number(distVal) || 0);
        else if (basis === "TONNE_KM") total = rate * (Number(distVal) || 0) * (Number(weightVal) || 0);
        setValue("revenue", String(Math.round(total)), { shouldValidate: true });
    };

    const pickContract = (cid) => {
        setContractId(cid);
        const ct = (contracts.data ?? []).find((x) => x.id === cid);
        if (!ct) return;
        const cust = customerById.get(ct.customer_id);
        if (cust) {
            setCustomer(cust);
            setValue("customer_id", cust.id, { shouldValidate: true });
        }
        if (trucks.some((t) => t.id === ct.vehicle_id)) {
            setValue("truck_id", ct.vehicle_id, { shouldValidate: true });
        }
    };

    const save = useApiMutation((d) => createTrip(d), {
        success: (t) => `Trip ${t.trip_number} dispatched`,
        invalidate: ["trips", "vehicles", "drivers"],
        onSuccess: (t) => navigate(`/trips/${t.id}`),
        errorToast: false,
    });

    const submit = (d) =>
        save.mutate(
            compact({
                ...d,
                trailer_id: d.trailer_id || undefined,
                driver_id: d.driver_id || undefined,
                planned_start: toIso(d.planned_start),
                planned_end: toIso(d.planned_end),
                stops: d.stops.map((s, i) => compact({ ...s, stop_order: i + 1, planned_arrival: s.planned_arrival ? toIso(s.planned_arrival) : undefined })),
            })
        );

    return (
        <form onSubmit={handleSubmit(submit)} noValidate className="mx-auto max-w-4xl">
            <PageHeader overline="Trips" title="New trip" description="Match a truck and driver to the cargo, then dispatch." />
            <div className="flex flex-col gap-6">
                {save.isError && <Notice tone="danger" title="The trip was not created">{apiError(save.error)}</Notice>}
                <Card>
                    <FormSection title="Customer and contract">
                        <SelectField
                            label="Link rental contract (optional)"
                            placeholder="Standalone freight trip (no rental contract)"
                            options={(contracts.data ?? [])
                                .filter((c) => ["DRAFT", "ACTIVE"].includes(c.status))
                                .map((c) => [c.id, `${c.contract_number} · ${c.customer_name || "Customer"} (${c.vehicle_plate || ""})`])}
                            value={contractId}
                            onChange={(e) => pickContract(e.target.value)}
                            hint="Selecting a contract auto-fills the customer and truck (SRS 4.2 step 4)."
                        />
                        <CustomerPicker
                            value={customer}
                            error={errors.customer_id}
                            onChange={(c) => {
                                setCustomer(c);
                                setValue("customer_id", c?.id ?? "", { shouldValidate: !!c });
                            }}
                        />
                    </FormSection>
                </Card>
                <Card>
                    <FormSection title="Cargo, route and quote">
                        <FormGrid>
                            <TextField label="Origin" required {...register("origin")} error={errors.origin} />
                            <TextField label="Destination" required {...register("destination")} error={errors.destination} />
                            <SelectField label="Cargo type" options={CARGO_TYPE} {...register("cargo_type")} />
                            <TextField
                                label="Weight (tonnes)"
                                type="number"
                                step="0.1"
                                min="0"
                                required
                                {...register("cargo_weight_tonnes", {
                                    onChange: (e) => recomputeQuote(pricingBasis, unitRate, distanceKm, e.target.value),
                                })}
                                error={errors.cargo_weight_tonnes}
                            />
                            <TextField label="Volume (m³)" type="number" step="0.1" min="0" {...register("cargo_volume_m3")} />
                            <SelectField
                                label="Quote basis (SRS 4.2)"
                                value={pricingBasis}
                                onChange={(e) => {
                                    setPricingBasis(e.target.value);
                                    recomputeQuote(e.target.value, unitRate, distanceKm);
                                }}
                                options={[
                                    ["TRIP", "Per trip (flat)"],
                                    ["DAY", `Per day (${tripDays}d)`],
                                    ["KM", "Per km"],
                                    ["TONNE_KM", "Per tonne-km"],
                                ]}
                            />
                            {pricingBasis !== "TRIP" && (
                                <TextField
                                    label={`Rate (${currency} / ${pricingBasis.toLowerCase().replace("_", "-")})`}
                                    type="number"
                                    min="0"
                                    value={unitRate}
                                    onChange={(e) => {
                                        setUnitRate(e.target.value);
                                        recomputeQuote(pricingBasis, e.target.value, distanceKm);
                                    }}
                                />
                            )}
                            {(pricingBasis === "KM" || pricingBasis === "TONNE_KM") && (
                                <TextField
                                    label="Distance (km)"
                                    type="number"
                                    min="0"
                                    value={distanceKm}
                                    onChange={(e) => {
                                        setDistanceKm(e.target.value);
                                        recomputeQuote(pricingBasis, unitRate, e.target.value);
                                    }}
                                />
                            )}
                            <TextField label={`Trip price (${currency})`} type="number" min="0" required {...register("revenue")} error={errors.revenue} />
                            <TextField label="Planned start" type="datetime-local" required {...register("planned_start")} error={errors.planned_start} />
                            <TextField label="Planned end" type="datetime-local" required {...register("planned_end")} error={errors.planned_end} />
                        </FormGrid>
                        <div className="flex flex-col gap-3">
                            <p className="text-sm font-semibold text-ink">Stops</p>
                            {stops.fields.map((f, i) => (
                                <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                                    <Field label={`Stop ${i + 1}`}>
                                        <Input placeholder="Place" {...register(`stops.${i}.location_name`)} error={errors.stops?.[i]?.location_name} />
                                    </Field>
                                    <Field label="Planned arrival">
                                        <Input type="datetime-local" {...register(`stops.${i}.planned_arrival`)} />
                                    </Field>
                                    <Button size="icon" variant="ghost" aria-label="Remove stop" icon={TrashIcon} onClick={() => stops.remove(i)} />
                                </div>
                            ))}
                            <div>
                                <Button size="sm" variant="ghost" icon={PlusIcon} onClick={() => stops.append({ location_name: "", planned_arrival: "" })}>
                                    Add stop
                                </Button>
                            </div>
                        </div>
                    </FormSection>
                </Card>
                <Card>
                    <FormSection title="Truck and driver">
                        <FormGrid>
                            <SelectField
                                label="Truck"
                                required
                                placeholder={trucks.length ? "Choose truck" : "No trucks registered"}
                                options={trucks.map((t) => [t.id, `${t.plate_number} · ${t.make} ${t.model} · ${categoryById.get(t.category_id)?.payload_capacity_tonnes ?? "?"} t · ${t.status.toLowerCase().replace(/_/g, " ")}`])}
                                {...register("truck_id")}
                                error={errors.truck_id}
                            />
                            <SelectField
                                label="Trailer"
                                placeholder="No trailer"
                                options={trucks.filter((t) => t.id !== w.truck_id).map((t) => [t.id, t.plate_number])}
                                {...register("trailer_id")}
                            />
                            <SelectField
                                label="Driver"
                                placeholder="Assign later"
                                options={(drivers.data ?? []).filter((d) => d.status === "AVAILABLE").map((d) => [d.id, `${d.full_name} · ${d.licence_classes.join(", ") || "no classes"}`])}
                                hint="Only available drivers; the licence class is checked (DRV-02)."
                                {...register("driver_id")}
                            />
                        </FormGrid>
                        {overweight && (
                            <Notice tone="danger" title="Over payload (BR-14)">
                                {w.cargo_weight_tonnes} t is above this truck's {payload} t capacity. Choose a bigger truck or split the load.
                            </Notice>
                        )}
                    </FormSection>
                </Card>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => navigate("/trips")}>Cancel</Button>
                    <Button type="submit" variant="primary" size="lg" loading={save.isPending} disabled={overweight}>
                        Dispatch trip
                    </Button>
                </div>
            </div>
        </form>
    );
}
