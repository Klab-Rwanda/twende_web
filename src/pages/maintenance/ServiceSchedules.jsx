import { useState } from "react";
import { CalendarCheckIcon, PencilSimpleIcon, PlusIcon, WrenchIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useServiceSchedules } from "../../hooks/queries.js";
import { bookScheduledService, createServiceSchedule, updateServiceSchedule } from "../../api/operations.js";
import { fmtDate, number, toDateInput } from "../../lib/format.js";
import { Badge, Plate, StatusBadge } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Checkbox, Field, FormGrid, Select, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

function ScheduleModal({ schedule, vehicles, onClose }) {
    const [err, setErr] = useState(null);
    const [form, setForm] = useState(() => ({
        vehicle_id: schedule?.vehicle_id ?? "",
        name: schedule?.name ?? "Engine oil and filter",
        interval_km: schedule?.interval_km ?? 5000,
        interval_days: schedule?.interval_days ?? 180,
        last_done_km: schedule?.last_done_km ?? "",
        last_done_date: schedule?.last_done_date ?? toDateInput(new Date()),
        warn_km: schedule?.warn_km ?? 500,
        warn_days: schedule?.warn_days ?? 7,
        is_active: schedule?.is_active ?? true,
    }));
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
    const save = useApiMutation(
        () => {
            const body = {
                name: form.name,
                interval_km: num(form.interval_km),
                interval_days: num(form.interval_days),
                last_done_km: num(form.last_done_km),
                last_done_date: form.last_done_date || null,
                warn_km: num(form.warn_km) ?? 0,
                warn_days: num(form.warn_days) ?? 0,
            };
            return schedule
                ? updateServiceSchedule(schedule.id, { ...body, is_active: form.is_active })
                : createServiceSchedule({ ...body, vehicle_id: form.vehicle_id });
        },
        { success: "Service schedule saved", invalidate: ["service-schedules", "alerts"], onSuccess: onClose }
    );
    const submit = () => {
        if (!schedule && !form.vehicle_id) return setErr("Choose a vehicle.");
        if (!form.name.trim()) return setErr("Enter the service name.");
        if (!num(form.interval_km) && !num(form.interval_days)) return setErr("Set at least a distance or time interval.");
        setErr(null);
        save.mutate();
    };
    return (
        <Modal
            open
            onClose={onClose}
            title={schedule ? `Service plan · ${schedule.vehicle_plate}` : "New service plan"}
            description="The service falls due at whichever comes first: the distance or the time since it was last done."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={submit}>Save</Button>
                </>
            }
        >
            {err && <Notice tone="warning" className="mb-4">{err}</Notice>}
            <FormGrid>
                {!schedule && (
                    <SelectField label="Vehicle" required placeholder="Choose vehicle" options={vehicles.map((v) => [v.id, `${v.plate_number} · ${v.make} ${v.model}`])} value={form.vehicle_id} onChange={set("vehicle_id")} />
                )}
                <TextField label="Service" required value={form.name} onChange={set("name")} />
                <TextField label="Every (km)" type="number" min="1" value={form.interval_km ?? ""} onChange={set("interval_km")} hint="Leave empty for time only" />
                <TextField label="Every (days)" type="number" min="1" value={form.interval_days ?? ""} onChange={set("interval_days")} hint="Leave empty for distance only" />
                <TextField label="Last done at (km)" type="number" min="0" value={form.last_done_km} onChange={set("last_done_km")} hint="Empty = current odometer" />
                <TextField label="Last done on" type="date" value={form.last_done_date} onChange={set("last_done_date")} />
                <TextField label="Warn ahead (km)" type="number" min="0" value={form.warn_km} onChange={set("warn_km")} />
                <TextField label="Warn ahead (days)" type="number" min="0" value={form.warn_days} onChange={set("warn_days")} />
            </FormGrid>
            {schedule && <Checkbox className="mt-4" label="Active" checked={form.is_active} onChange={set("is_active")} />}
        </Modal>
    );
}

function BookServiceModal({ schedule, onClose }) {
    const [err, setErr] = useState(null);
    const [form, setForm] = useState({ garage_name: "", start_date: toDateInput(new Date()), estimated_completion_date: "", downtime_hours: 8 });
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const save = useApiMutation(
        () => bookScheduledService(schedule.id, { ...form, estimated_completion_date: form.estimated_completion_date || null, downtime_hours: Number(form.downtime_hours) || 0 }),
        { success: (o) => `Work order ${o.order_number} opened`, invalidate: ["work-orders", "service-schedules", "vehicles"], onSuccess: onClose }
    );
    const submit = () => {
        if (!form.garage_name.trim()) return setErr("Enter the garage name.");
        if (!form.start_date) return setErr("Pick the start date.");
        if (form.estimated_completion_date && form.estimated_completion_date < form.start_date) {
            return setErr("Expected completion cannot be before the start date.");
        }
        setErr(null);
        save.mutate();
    };
    return (
        <Modal
            open
            onClose={onClose}
            title={`Book ${schedule.name}`}
            description={`${schedule.vehicle_plate}: completing the work order restarts this plan from the odometer reading you enter.`}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={submit}>Open work order</Button>
                </>
            }
        >
            {err && <Notice tone="warning" className="mb-4">{err}</Notice>}
            <FormGrid>
                <TextField label="Garage" required value={form.garage_name} onChange={set("garage_name")} />
                <TextField label="Expected downtime (hours)" type="number" min="0" value={form.downtime_hours} onChange={set("downtime_hours")} />
                <TextField label="Start" type="date" required value={form.start_date} onChange={set("start_date")} />
                <TextField label="Expected completion" type="date" value={form.estimated_completion_date} onChange={set("estimated_completion_date")} />
            </FormGrid>
        </Modal>
    );
}


export default function ServiceSchedules({ vehicles }) {
    const { can } = useAuth();
    const [filter, setFilter] = useState("");
    const [modal, setModal] = useState(null);
    const schedules = useServiceSchedules();
    const rows = (schedules.data ?? []).filter((s) => !filter || s.due_status === filter);
    const left = (s) =>
        [
            s.km_left !== null && `${number(Math.abs(s.km_left))} km ${s.km_left <= 0 ? "over" : "left"}`,
            s.days_left !== null && `${Math.abs(s.days_left)} d ${s.days_left <= 0 ? "over" : "left"}`,
        ]
            .filter(Boolean)
            .join(" · ");
    return (
        <>
            <Toolbar>
                <Field label="Due">
                    <Select value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="All plans" options={[["OVERDUE", "Overdue"], ["DUE_SOON", "Due soon"], ["OK", "OK"]]} className="w-40" />
                </Field>
                {can("maintenance.create") && <Button className="ml-auto" icon={PlusIcon} onClick={() => setModal({ edit: null })}>New service plan</Button>}
            </Toolbar>
            <DataTable
                query={schedules}
                rows={rows}
                empty={<EmptyState icon={CalendarCheckIcon} title="No service plans" description="Add oil changes, tyre rotations or yearly inspections per vehicle." />}
                columns={[
                    { key: "v", header: "Vehicle", cell: (s) => <Plate>{s.vehicle_plate}</Plate> },
                    { key: "n", header: "Service", cell: (s) => <span className="font-medium">{s.name}</span> },
                    { key: "i", header: "Every", cell: (s) => [s.interval_km && `${number(s.interval_km)} km`, s.interval_days && `${s.interval_days} days`].filter(Boolean).join(" or "), hideOnMobile: true },
                    { key: "l", header: "Last done", cell: (s) => `${fmtDate(s.last_done_date)} · ${number(s.last_done_km)} km`, hideOnMobile: true },
                    { key: "n2", header: "Next due", cell: (s) => [s.next_due_km !== null && `${number(s.next_due_km)} km`, s.next_due_date && fmtDate(s.next_due_date)].filter(Boolean).join(" / ") },
                    { key: "r", header: "Left", cell: left, hideOnMobile: true },
                    { key: "s", header: "Status", cell: (s) => (s.is_active ? <StatusBadge kind="schedule" value={s.due_status} /> : <Badge>Paused</Badge>) },
                    {
                        key: "a",
                        header: "",
                        align: "right",
                        cell: (s) => (
                            <span className="inline-flex gap-1">
                                {can("maintenance.create") && s.due_status !== "OK" && <IconButton label="Book this service" icon={WrenchIcon} onClick={() => setModal({ book: s })} />}
                                {can("maintenance.update") && <IconButton label="Edit plan" icon={PencilSimpleIcon} onClick={() => setModal({ edit: s })} />}
                            </span>
                        ),
                    },
                ]}
            />
            {modal && "edit" in modal && <ScheduleModal schedule={modal.edit} vehicles={vehicles} onClose={() => setModal(null)} />}
            {modal?.book && <BookServiceModal schedule={modal.book} onClose={() => setModal(null)} />}
        </>
    );
}
