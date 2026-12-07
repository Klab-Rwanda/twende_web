import { useState } from "react";
import { ArrowsLeftRightIcon, MinusCircleIcon, PackageIcon, PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useTransfers } from "../../hooks/queries.js";
import { updateVehicle } from "../../api/fleet.js";
import { cancelTransfer, dispatchTransfer, receiveTransfer, requestTransfer } from "../../api/operations.js";
import { fmtDateTime, toIso, toLocalInput } from "../../lib/format.js";
import { Card, CardHeader, StatusBadge } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { FormGrid, Input, SelectField, TextField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";

function EquipmentModal({ vehicle, onClose }) {
    const [items, setItems] = useState(() => (vehicle.equipment?.length ? vehicle.equipment : [{ name: "Spare tyre", quantity: 1 }]).map((e) => ({ serial_number: "", ...e })));
    const update = (i, k, v) => setItems((list) => list.map((e, j) => (j === i ? { ...e, [k]: v } : e)));
    const save = useApiMutation(
        (_, tenantId) =>
            updateVehicle(tenantId, vehicle.id, {
                equipment: items.filter((e) => e.name.trim()).map((e) => ({ name: e.name.trim(), quantity: Number(e.quantity) || 1, serial_number: e.serial_number || null })),
            }),
        { success: "Equipment list saved", invalidate: ["vehicle", "vehicles"], onSuccess: onClose }
    );
    return (
        <Modal
            open
            onClose={onClose}
            title="Equipment with this vehicle"
            description="Listed on the rental contract and checked at handover and return."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>Save</Button>
                </>
            }
        >
            <div className="flex flex-col gap-2">
                {items.map((e, i) => (
                    <div key={i} className="grid grid-cols-1 items-center gap-2 border-b border-line pb-2 last:border-b-0 sm:grid-cols-[1fr_4.5rem_8rem_auto] sm:border-0 sm:pb-0">
                        <Input aria-label="Item" value={e.name} placeholder="Jack, warning triangle, child seat…" onChange={(ev) => update(i, "name", ev.target.value)} />
                        <Input aria-label="Quantity" type="number" min="1" value={e.quantity} onChange={(ev) => update(i, "quantity", ev.target.value)} />
                        <Input aria-label="Serial number" value={e.serial_number ?? ""} placeholder="Serial (optional)" onChange={(ev) => update(i, "serial_number", ev.target.value)} />
                        <IconButton label="Remove item" icon={MinusCircleIcon} onClick={() => setItems((list) => list.filter((_, j) => j !== i))} />
                    </div>
                ))}
                <Button size="sm" variant="ghost" icon={PlusIcon} className="self-start" onClick={() => setItems((l) => [...l, { name: "", quantity: 1, serial_number: "" }])}>
                    Add item
                </Button>
            </div>
        </Modal>
    );
}


export function EquipmentCard({ vehicle }) {
    const { can } = useAuth();
    const [open, setOpen] = useState(false);
    const items = vehicle.equipment ?? [];
    return (
        <Card>
            <CardHeader
                title="Equipment"
                actions={can("vehicle.update") && <IconButton label="Edit equipment" icon={PencilSimpleIcon} onClick={() => setOpen(true)} />}
            />
            {items.length === 0 ? (
                <p className="text-sm text-muted">Nothing listed. Add the spare tyre, jack, triangle and any extras so they are checked at return.</p>
            ) : (
                <ul className="flex flex-col gap-1.5 text-sm">
                    {items.map((e, i) => (
                        <li key={i} className="flex items-center gap-2">
                            <PackageIcon className="size-4 text-muted" aria-hidden />
                            <span className="text-ink">{e.quantity > 1 ? `${e.quantity} × ` : ""}{e.name}</span>
                            {e.serial_number && <span className="text-xs text-muted">{e.serial_number}</span>}
                        </li>
                    ))}
                </ul>
            )}
            {open && <EquipmentModal vehicle={vehicle} onClose={() => setOpen(false)} />}
        </Card>
    );
}

function TransferModal({ vehicle, onClose }) {
    const branches = useBranches();
    const [form, setForm] = useState(() => {
        const start = new Date(Date.now() + 3600000);
        return {
            to_branch_id: "",
            planned_departure: toLocalInput(start),
            planned_arrival: toLocalInput(new Date(start.getTime() + 4 * 3600000)),
            driver_name: "",
            reason: "",
        };
    });
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const save = useApiMutation(
        () =>
            requestTransfer({
                vehicle_id: vehicle.id,
                to_branch_id: form.to_branch_id,
                planned_departure: toIso(form.planned_departure),
                planned_arrival: toIso(form.planned_arrival),
                driver_name: form.driver_name || null,
                reason: form.reason || null,
            }),
        { success: "Transfer requested", invalidate: ["transfers", "vehicle", "availability"], onSuccess: onClose }
    );
    return (
        <Modal
            open
            onClose={onClose}
            title={`Move ${vehicle.plate_number} to another branch`}
            description="The vehicle cannot be booked while it is on the road. Its home branch changes when the other branch receives it."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} disabled={!form.to_branch_id} onClick={() => save.mutate()}>Request transfer</Button>
                </>
            }
        >
            <FormGrid>
                <SelectField
                    label="To branch"
                    required
                    placeholder="Choose branch"
                    options={(branches.data ?? []).filter((b) => b.id !== vehicle.branch_id).map((b) => [b.id, b.name])}
                    value={form.to_branch_id}
                    onChange={set("to_branch_id")}
                />
                <TextField label="Driver" value={form.driver_name} onChange={set("driver_name")} placeholder="Who drives it" />
                <TextField label="Leaves" type="datetime-local" value={form.planned_departure} onChange={set("planned_departure")} />
                <TextField label="Arrives" type="datetime-local" value={form.planned_arrival} onChange={set("planned_arrival")} />
            </FormGrid>
            <TextField className="mt-4" label="Reason" value={form.reason} onChange={set("reason")} placeholder="High demand in Musanze this weekend" />
        </Modal>
    );
}

function MileageAction({ transfer, kind }) {
    const [km, setKm] = useState("");
    const fn = kind === "dispatch" ? dispatchTransfer : receiveTransfer;
    const run = useApiMutation(() => fn(transfer.id, { mileage: km === "" ? null : Number(km) }), {
        success: kind === "dispatch" ? "Vehicle on its way" : "Vehicle received at the new branch",
        invalidate: ["transfers", "vehicle", "vehicles", "availability"],
    });
    return (
        <div className="flex items-end gap-2">
            <Input aria-label="Odometer" type="number" min="0" className="w-32" placeholder="Odometer km" value={km} onChange={(e) => setKm(e.target.value)} />
            <Button size="sm" variant={kind === "receive" ? "primary" : "secondary"} loading={run.isPending} onClick={() => run.mutate()}>
                {kind === "dispatch" ? "Dispatch" : "Receive"}
            </Button>
        </div>
    );
}


export function TransferCard({ vehicle }) {
    const { can } = useAuth();
    const [open, setOpen] = useState(false);
    const [confirmCancelId, setConfirmCancelId] = useState(null);
    const transfers = useTransfers({ vehicle_id: vehicle.id });
    const cancel = useApiMutation((id) => cancelTransfer(id), {
        success: "Transfer cancelled",
        invalidate: ["transfers", "availability"],
        onSuccess: () => setConfirmCancelId(null),
    });
    const list = (transfers.data ?? []).slice(0, 4);
    const active = list.find((t) => ["REQUESTED", "IN_TRANSIT"].includes(t.status));
    const canMove = can("vehicle.update");
    return (
        <Card>
            <CardHeader
                title="Branch transfers"
                actions={canMove && !active && vehicle.status === "AVAILABLE" && <Button size="sm" icon={ArrowsLeftRightIcon} onClick={() => setOpen(true)}>Transfer</Button>}
            />
            {list.length === 0 ? (
                <p className="text-sm text-muted">Never moved between branches.</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {list.map((t) => (
                        <li key={t.id} className="flex flex-col gap-2 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-ink">{t.from_branch_name} → {t.to_branch_name}</span>
                                <StatusBadge kind="transfer" value={t.status === "REQUESTED" ? "PENDING" : t.status === "RECEIVED" ? "COMPLETED" : t.status} />
                            </div>
                            <span className="text-muted">
                                {t.status === "RECEIVED" ? `Arrived ${fmtDateTime(t.received_at)}` : `Planned ${fmtDateTime(t.planned_departure)} – ${fmtDateTime(t.planned_arrival)}`}
                                {t.driver_name ? ` · ${t.driver_name}` : ""}
                            </span>
                            {canMove && t === active && (
                                <div className="flex flex-wrap items-end gap-2">
                                    <MileageAction transfer={t} kind={t.status === "REQUESTED" ? "dispatch" : "receive"} />
                                    <Button size="sm" variant="ghost" loading={cancel.isPending} onClick={() => setConfirmCancelId(t.id)}>Cancel</Button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {open && <TransferModal vehicle={vehicle} onClose={() => setOpen(false)} />}
            <ConfirmDialog
                open={!!confirmCancelId}
                onClose={() => setConfirmCancelId(null)}
                onConfirm={() => cancel.mutate(confirmCancelId)}
                loading={cancel.isPending}
                danger
                title="Cancel branch transfer?"
                confirmLabel="Cancel transfer"
            >
                This will cancel the scheduled branch transfer and return the vehicle to normal branch availability.
            </ConfirmDialog>
        </Card>
    );
}
