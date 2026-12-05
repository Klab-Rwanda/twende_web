import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowLeftIcon,
    PencilSimpleIcon,
    PlusIcon,
    TagIcon,
    TrashIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCategories, useVehicles } from "../../hooks/queries.js";
import { createCategory, deleteCategory, updateCategory } from "../../api/fleet.js";
import { label } from "../../lib/format.js";
import { BODY_TYPE, FUEL_TYPE, TRANSMISSION } from "../../lib/enums.js";
import { categorySchema, compact } from "../../validations/schemas.js";
import { Badge, Card, PageHeader, SummaryStrip } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

const SUGGESTED = "Economy, Compact, Sedan, SUV, 4x4, Luxury, Pickup, Van, Minibus, Light truck, Medium truck, Heavy truck, Electric, Hybrid";

function CategoryModal({ category, open, onClose }) {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(categorySchema),
        defaultValues: category
            ? Object.fromEntries(Object.entries(category).map(([k, v]) => [k, v ?? ""]))
            : { name: "", vehicle_class: "CAR", body_type: "SEDAN", seats: 5, doors: 4, transmission: "AUTOMATIC", fuel_type: "PETROL", description: "" },
    });
    const cls = useWatch({ control, name: "vehicle_class" });
    const save = useApiMutation(
        (d, tenantId) => (category ? updateCategory(tenantId, category.id, compact(d)) : createCategory(tenantId, compact(d))),
        { success: "Category saved", invalidate: ["categories"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={category ? "Edit category" : "New category"}
            description={`Common categories: ${SUGGESTED}.`}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save category</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <TextField label="Name" required {...register("name")} error={errors.name} />
                    <SelectField label="Class" options={[["CAR", "Car"], ["TRUCK", "Truck"]]} {...register("vehicle_class")} />
                    <SelectField label="Body type" options={BODY_TYPE} {...register("body_type")} />
                    <SelectField label="Transmission" options={TRANSMISSION} {...register("transmission")} />
                    <SelectField label="Fuel" options={FUEL_TYPE} {...register("fuel_type")} />
                    {cls === "TRUCK" ? (
                        <>
                            <TextField label="Payload (tonnes)" type="number" step="0.1" min="0" {...register("payload_capacity_tonnes")} error={errors.payload_capacity_tonnes} />
                            <TextField label="Cargo volume (m³)" type="number" step="0.1" min="0" {...register("cargo_volume_m3")} />
                        </>
                    ) : (
                        <>
                            <TextField label="Seats" type="number" min="1" {...register("seats")} error={errors.seats} />
                            <TextField label="Doors" type="number" min="0" {...register("doors")} />
                        </>
                    )}
                </FormGrid>
                <TextareaField label="Description" rows={2} {...register("description")} />
            </div>
        </Modal>
    );
}

export default function Categories() {
    const { can } = useAuth();
    const [modal, setModal] = useState(null);
    const categories = useCategories();
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const canEdit = can("rate.manage", "vehicle.create");
    const count = (id) => (vehicles.data ?? []).filter((v) => v.category_id === id).length;
    const remove = useApiMutation((id, tenantId) => deleteCategory(tenantId, id), {
        success: "Category deleted",
        invalidate: ["categories"],
        onSuccess: () => setModal(null),
    });

    return (
        <>
            <Link to="/fleet" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Fleet
            </Link>
            <PageHeader
                overline="Fleet"
                title="Vehicle categories"
                description="Bookings can reserve a category; rate plans are set per category."
                actions={canEdit && <Button variant="primary" icon={PlusIcon} onClick={() => setModal({ category: null })}>New category</Button>}
            />
            <SummaryStrip
                loading={categories.isLoading}
                items={[
                    ["Categories", (categories.data ?? []).length],
                    ["Vehicles", (vehicles.data ?? []).length],
                    [
                        "Average per category",
                        (categories.data ?? []).length ? Math.round((vehicles.data ?? []).length / categories.data.length) : 0,
                    ],
                ]}
            />
            <Card padded={false}>
                <DataTable
                    query={categories}
                    empty={<EmptyState icon={TagIcon} title="No categories yet" description={SUGGESTED} />}
                    columns={[
                        { key: "name", header: "Category", cell: (c) => <span className="font-semibold">{c.name}</span> },
                        { key: "class", header: "Class", cell: (c) => <Badge tone={c.vehicle_class === "TRUCK" ? "violet" : "blue"}>{label(c.vehicle_class)}</Badge> },
                        { key: "body", header: "Body", cell: (c) => label(c.body_type) },
                        { key: "cap", header: "Capacity", cell: (c) => (c.vehicle_class === "TRUCK" ? `${c.payload_capacity_tonnes ?? "—"} t` : `${c.seats ?? "—"} seats`) },
                        { key: "trans", header: "Transmission", cell: (c) => label(c.transmission), hideOnMobile: true },
                        { key: "n", header: "Vehicles", align: "right", cell: (c) => count(c.id) },
                        {
                            key: "act",
                            header: "",
                            align: "right",
                            cell: (c) =>
                                canEdit && (
                                    <span className="inline-flex">
                                        <IconButton label="Edit category" icon={PencilSimpleIcon} onClick={() => setModal({ category: c })} />
                                        <IconButton label="Delete category" icon={TrashIcon} onClick={() => setModal({ remove: c })} />
                                    </span>
                                ),
                        },
                    ]}
                />
            </Card>
            {modal && "category" in modal && <CategoryModal category={modal.category} open onClose={() => setModal(null)} />}
            <ConfirmDialog
                open={!!modal?.remove}
                onClose={() => setModal(null)}
                onConfirm={() => remove.mutate(modal.remove.id)}
                loading={remove.isPending}
                danger
                title="Delete this category?"
                confirmLabel="Delete"
            >
                {modal?.remove && (count(modal.remove.id) ? `${count(modal.remove.id)} vehicles use “${modal.remove.name}”. Move them first.` : `“${modal.remove.name}” will be removed.`)}
            </ConfirmDialog>
        </>
    );
}
