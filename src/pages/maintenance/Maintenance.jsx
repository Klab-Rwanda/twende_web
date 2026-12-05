import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileXIcon, PencilSimpleIcon, PlusIcon, WrenchIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useExpiringDocuments, useLookup, useServiceSchedules, useVehicles, useWorkOrders } from "../../hooks/queries.js";
import ServiceSchedules from "./ServiceSchedules.jsx";
import { createWorkOrder, updateWorkOrder } from "../../api/operations.js";
import { fmtDate, label, toDateInput } from "../../lib/format.js";
import { WORK_ORDER_STATUS, WORK_ORDER_TYPE } from "../../lib/enums.js";
import { compact, workOrderSchema, workOrderUpdateSchema } from "../../validations/schemas.js";
import { Badge, Card, Kpi, Mono, Money, PageHeader, Plate, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Field, FormGrid, Select, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

function NewOrderModal({ vehicles, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(workOrderSchema),
        defaultValues: { vehicle_id: "", order_type: "PREVENTIVE", garage_name: "", description: "", parts_cost: 0, labour_cost: 0, start_date: toDateInput(new Date()), estimated_completion_date: "", downtime_hours: 0 },
    });
    const save = useApiMutation((d) => createWorkOrder(compact(d)), {
        success: (o) => `Work order ${o.order_number} opened`,
        invalidate: ["work-orders", "vehicles", "dashboard"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="Open a work order"
            description="The slot is reserved on the availability board so bookings can't overlap it (MNT-04)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Open work order</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <FormGrid>
                    <SelectField label="Vehicle" required placeholder="Choose vehicle" options={vehicles.map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])} {...register("vehicle_id")} error={errors.vehicle_id} />
                    <SelectField label="Type" options={WORK_ORDER_TYPE} {...register("order_type")} />
                    <TextField label="Garage" required {...register("garage_name")} error={errors.garage_name} />
                    <TextField label="Expected downtime (hours)" type="number" min="0" {...register("downtime_hours")} />
                    <TextField label="Start" type="date" required {...register("start_date")} error={errors.start_date} />
                    <TextField label="Expected completion" type="date" {...register("estimated_completion_date")} />
                    <TextField label={`Parts (${currency})`} type="number" min="0" {...register("parts_cost")} />
                    <TextField label={`Labour (${currency})`} type="number" min="0" {...register("labour_cost")} />
                </FormGrid>
                <TextareaField label="Work to do" required rows={3} placeholder="Oil and filter, brake pads front…" {...register("description")} error={errors.description} />
            </div>
        </Modal>
    );
}

function UpdateOrderModal({ order, open, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(workOrderUpdateSchema),
        defaultValues: { status: order.status, garage_name: order.garage_name, parts_cost: order.parts_cost, labour_cost: order.labour_cost, actual_completion_date: order.actual_completion_date ?? "", downtime_hours: order.downtime_hours },
    });
    const save = useApiMutation((d) => updateWorkOrder(order.id, compact(d)), {
        success: "Work order updated",
        invalidate: ["work-orders", "vehicles", "vehicle", "dashboard", "maintenance-summary"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Work order ${order.order_number}`}
            description="Completing the order makes the vehicle available again."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save</Button>
                </>
            }
        >
            <FormGrid>
                <SelectField label="Status" options={WORK_ORDER_STATUS} {...register("status")} />
                <TextField label="Garage" {...register("garage_name")} error={errors.garage_name} />
                <TextField label={`Parts (${currency})`} type="number" min="0" {...register("parts_cost")} />
                <TextField label={`Labour (${currency})`} type="number" min="0" {...register("labour_cost")} />
                <TextField label="Completed on" type="date" {...register("actual_completion_date")} />
                <TextField label="Downtime (hours)" type="number" min="0" {...register("downtime_hours")} />
                {order.service_schedule_id && (
                    <TextField label="Odometer at service (km)" type="number" min="0" hint="Restarts the service plan from this reading" {...register("odometer_at_service")} />
                )}
            </FormGrid>
        </Modal>
    );
}

export default function Maintenance() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [tab, setTab] = useState("orders");
    const [status, setStatus] = useState("");
    const [days, setDays] = useState(30);
    const [modal, setModal] = useState(null);
    const orders = useWorkOrders();
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const expiring = useExpiringDocuments(days, { enabled: can("vehicle.view") });
    const vehicleById = useLookup(vehicles.data);

    const all = [...(orders.data ?? [])].sort((a, b) => new Date(b.start_date) - new Date(a.start_date));
    const rows = all.filter((o) => !status || o.status === status);
    const open = all.filter((o) => ["SCHEDULED", "IN_PROGRESS", "DRAFT"].includes(o.status));
    const cost = all.filter((o) => o.status === "COMPLETED").reduce((s, o) => s + Number(o.total_cost || 0), 0);
    const expired = (expiring.data ?? []).filter((d) => d.is_expired);
    const schedules = useServiceSchedules({ due_only: true });
    const dueCount = schedules.data?.length ?? 0;

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Maintenance"
                description="Work orders, repair costs and documents that are about to expire."
                actions={can("maintenance.create") && <Button variant="primary" icon={PlusIcon} onClick={() => setModal("new")}>Open work order</Button>}
            />
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Kpi featured label="Open work orders" value={open.length} icon={WrenchIcon} tone="violet" />
                <Kpi label="Completed repair cost" value={<Money value={cost} />} />
                <Kpi label="Expired documents" value={expired.length} icon={FileXIcon} tone={expired.length ? "danger" : undefined} />
            </div>
            <Card padded={false}>
                <Tabs className="px-2" value={tab} onChange={setTab} tabs={[["orders", "Work orders", all.length], ["schedules", "Service plans", dueCount || undefined], ["documents", "Expiring documents", expiring.data?.length]]} />
                {tab === "schedules" ? (
                    <ServiceSchedules vehicles={vehicles.data ?? []} />
                ) : tab === "orders" ? (
                    <>
                        <Toolbar>
                            <Field label="Status">
                                <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Any status" options={WORK_ORDER_STATUS} className="w-44" />
                            </Field>
                        </Toolbar>
                        <DataTable
                            query={orders}
                            rows={rows}
                            empty={<EmptyState icon={WrenchIcon} title="No work orders" />}
                            columns={[
                                { key: "no", header: "Order", cell: (o) => <Mono>{o.order_number}</Mono> },
                                { key: "v", header: "Vehicle", cell: (o) => (vehicleById.get(o.vehicle_id) ? <Plate>{vehicleById.get(o.vehicle_id).plate_number}</Plate> : "—") },
                                { key: "t", header: "Type", cell: (o) => label(o.order_type) },
                                { key: "d", header: "Work", cell: (o) => <span className="line-clamp-1 max-w-64">{o.description}</span>, hideOnMobile: true },
                                { key: "g", header: "Garage", cell: (o) => o.garage_name, hideOnMobile: true },
                                { key: "s", header: "Start", cell: (o) => fmtDate(o.start_date) },
                                { key: "c", header: "Cost", align: "right", cell: (o) => <Money value={o.total_cost} /> },
                                { key: "st", header: "Status", cell: (o) => <StatusBadge kind="workOrder" value={o.status} /> },
                                { key: "a", header: "", align: "right", cell: (o) => can("maintenance.update") && <IconButton label="Update work order" icon={PencilSimpleIcon} onClick={() => setModal({ order: o })} /> },
                            ]}
                        />
                    </>
                ) : (
                    <>
                        <Toolbar>
                            <Field label="Expiring within">
                                <Select value={days} onChange={(e) => setDays(Number(e.target.value))} options={[[7, "7 days"], [14, "14 days"], [30, "30 days"], [90, "90 days"]]} className="w-36" />
                            </Field>
                        </Toolbar>
                        <DataTable
                            query={expiring}
                            rowKey={(d) => d.document_id}
                            onRowClick={(d) => navigate(`/fleet/${d.vehicle_id}`)}
                            empty={<EmptyState icon={FileXIcon} title="Nothing expiring" description={`No documents expire in the next ${days} days.`} />}
                            columns={[
                                { key: "p", header: "Vehicle", cell: (d) => (<span className="flex items-center gap-2"><Plate>{d.plate_number}</Plate><span className="text-muted">{d.vehicle}</span></span>) },
                                { key: "t", header: "Document", cell: (d) => label(d.document_type) },
                                { key: "n", header: "Number", cell: (d) => <Mono>{d.document_number}</Mono>, hideOnMobile: true },
                                { key: "e", header: "Expires", cell: (d) => fmtDate(d.expiry_date) },
                                {
                                    key: "l",
                                    header: "Days left",
                                    cell: (d) => (d.is_expired ? <Badge tone="danger">Expired</Badge> : <Badge tone={d.days_left <= 7 ? "danger" : "warning"}>{d.days_left} days</Badge>),
                                },
                                { key: "c", header: "Critical", cell: (d) => (d.is_critical ? "Blocks rental" : "No"), hideOnMobile: true },
                            ]}
                        />
                    </>
                )}
            </Card>
            {modal === "new" && <NewOrderModal vehicles={vehicles.data ?? []} open onClose={() => setModal(null)} />}
            {modal?.order && <UpdateOrderModal order={modal.order} open onClose={() => setModal(null)} />}
        </>
    );
}
