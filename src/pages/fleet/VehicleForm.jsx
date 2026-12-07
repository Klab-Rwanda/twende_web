import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useCategories, useVehicle } from "../../hooks/queries.js";
import { createVehicle, updateVehicle } from "../../api/fleet.js";
import { apiError } from "../../lib/http.js";
import { OWNERSHIP } from "../../lib/enums.js";
import { compact, vehicleSchema } from "../../validations/schemas.js";
import { Card, PageHeader } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { FormGrid, FormSection, SelectField, TextField } from "../../components/ui/Form.jsx";
import { ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";

const EMPTY = {
    plate_number: "",
    vin: "",
    make: "",
    model: "",
    year: new Date().getFullYear(),
    color: "",
    branch_id: "",
    category_id: "",
    current_mileage: 0,
    fuel_tank_capacity_l: 60,
    current_fuel_level_pct: 100,
    ownership_type: "OWNED",
    purchase_cost: "",
    annual_depreciation_rate: "",
};

export default function VehicleForm() {
    const { id } = useParams();
    const editing = !!id;
    const navigate = useNavigate();
    const { currency } = useAuth();
    const vehicle = useVehicle(id);
    const branches = useBranches();
    const categories = useCategories();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ resolver: zodResolver(vehicleSchema), defaultValues: EMPTY });

    useEffect(() => {
        if (vehicle.data) {
            const v = vehicle.data;
            reset({ ...EMPTY, ...Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val ?? ""])) });
        }
    }, [vehicle.data, reset]);

    const save = useApiMutation((d, tenantId) => (editing ? updateVehicle(tenantId, id, d) : createVehicle(tenantId, d)), {
        success: (v) => (editing ? "Vehicle updated" : `${v.plate_number} added to the fleet`),
        invalidate: ["vehicles", "vehicle", "dashboard"],
        onSuccess: (v) => navigate(`/fleet/${v.id}`),
        errorToast: false,
    });

    if (editing && vehicle.isLoading) return <Spinner />;
    if (editing && vehicle.isError) return <ErrorState error={vehicle.error} onRetry={vehicle.refetch} />;
    const noCategories = categories.data?.length === 0;

    return (
        <form onSubmit={handleSubmit((d) => save.mutate(compact(d)))} noValidate className="mx-auto max-w-4xl">
            <Link to={editing ? `/fleet/${id}` : "/fleet"} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> {editing ? "Vehicle" : "Fleet"}
            </Link>
            <PageHeader overline="Fleet" title={editing ? "Edit vehicle" : "Add vehicle"} />
            <div className="flex flex-col gap-6">
                {save.isError && <Notice tone="danger" title="Not saved">{apiError(save.error)}</Notice>}
                {categories.isError && <Notice tone="danger" title="Could not load categories">{apiError(categories.error)}</Notice>}
                {branches.isError && <Notice tone="danger" title="Could not load branches">{apiError(branches.error)}</Notice>}
                {noCategories && (
                    <Notice tone="warning" title="No categories yet">
                        Create a vehicle category first. <Link to="/fleet/categories" className="underline">Add categories</Link>
                    </Notice>
                )}
                <Card>
                    <FormSection title="Identity">
                        <FormGrid cols={3}>
                            <TextField label="Plate number" required className="[&_input]:font-mono [&_input]:uppercase" placeholder="RAD 214 B" {...register("plate_number")} error={errors.plate_number} />
                            <TextField label="VIN / chassis" className="[&_input]:font-mono" {...register("vin")} error={errors.vin} />
                            <TextField label="Colour" {...register("color")} />
                            <TextField label="Make" required placeholder="Toyota" {...register("make")} error={errors.make} />
                            <TextField label="Model" required placeholder="Land Cruiser" {...register("model")} error={errors.model} />
                            <TextField label="Year" type="number" required {...register("year")} error={errors.year} />
                        </FormGrid>
                    </FormSection>
                </Card>
                <Card>
                    <FormSection title="Where and what">
                        <FormGrid>
                            <SelectField label="Category" required placeholder={categories.isLoading ? "Loading categories..." : "Choose category"} options={(categories.data ?? []).map((c) => [c.id, c.name])} {...register("category_id")} error={errors.category_id} />
                            <SelectField label="Home branch" required placeholder={branches.isLoading ? "Loading branches..." : "Choose branch"} options={(branches.data ?? []).map((b) => [b.id, b.name])} {...register("branch_id")} error={errors.branch_id} />
                            <TextField label="Current mileage (km)" type="number" min="0" {...register("current_mileage")} error={errors.current_mileage} />
                            <TextField label="Fuel tank (L)" type="number" min="0" {...register("fuel_tank_capacity_l")} error={errors.fuel_tank_capacity_l} />
                            <TextField label="Current fuel (%)" type="number" min="0" max="100" {...register("current_fuel_level_pct")} error={errors.current_fuel_level_pct} />
                        </FormGrid>
                    </FormSection>
                </Card>
                <Card>
                    <FormSection title="Ownership and value" description="Used to compute book value and depreciation in profitability.">
                        <FormGrid cols={3}>
                            <SelectField label="Ownership" options={OWNERSHIP} {...register("ownership_type")} />
                            <TextField label={`Purchase cost (${currency})`} type="number" min="0" {...register("purchase_cost")} error={errors.purchase_cost} />
                            <TextField label="Depreciation per year (%)" type="number" min="0" max="100" step="0.1" {...register("annual_depreciation_rate")} error={errors.annual_depreciation_rate} />
                        </FormGrid>
                    </FormSection>
                </Card>
                <div className="flex justify-end gap-2">
                    <ButtonLink to={editing ? `/fleet/${id}` : "/fleet"} variant="ghost">Cancel</ButtonLink>
                    <Button type="submit" variant="primary" size="lg" loading={save.isPending}>
                        {editing ? "Save changes" : "Add vehicle"}
                    </Button>
                </div>
            </div>
        </form>
    );
}
