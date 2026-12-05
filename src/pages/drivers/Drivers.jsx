import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PencilSimpleIcon, UserPlusIcon, UsersIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, useDrivers } from "../../hooks/queries.js";
import { createDriver, updateDriver } from "../../api/operations.js";
import { fmtDate, label, relativeDays } from "../../lib/format.js";
import { DRIVER_STATUS } from "../../lib/enums.js";
import { compact, driverSchema } from "../../validations/schemas.js";
import { Badge, Card, Money, PageHeader, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

function DriverModal({ driver, open, onClose }) {
    const { currency } = useAuth();
    const branches = useBranches();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(driverSchema),
        defaultValues: driver
            ? { ...driver, email: driver.email ?? "", branch_id: driver.branch_id ?? "", date_of_birth: driver.date_of_birth ?? "", licence_classes: driver.licence_classes.join(", "), password: "" }
            : { full_name: "", phone: "", email: "", licence_number: "", licence_classes: "", licence_expiry_date: "", date_of_birth: "", daily_rate: 0, branch_id: "", password: "", status: "AVAILABLE" },
    });
    const save = useApiMutation(
        (d) => {
            const classes = d.licence_classes ? d.licence_classes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) : [];
            const body = { ...d, licence_classes: classes };
            if (driver) {
                delete body.licence_number;
                delete body.password;
                return updateDriver(driver.id, compact(body));
            }
            delete body.status;
            return createDriver(compact(body));
        },
        { success: "Driver saved", invalidate: ["drivers", "users"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={driver ? "Edit driver" : "Add driver"}
            description="Licence classes decide which vehicles a driver can take (DRV-02)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save driver</Button>
                </>
            }
        >
            <FormGrid>
                <TextField label="Full name" required {...register("full_name")} error={errors.full_name} />
                <TextField label="Phone" type="tel" required {...register("phone")} error={errors.phone} />
                <TextField label="Email" type="email" {...register("email")} error={errors.email} />
                <TextField label="Licence no." required disabled={!!driver} {...register("licence_number")} error={errors.licence_number} />
                <TextField label="Licence classes" placeholder="B, C, CE" hint="Include heavy-goods classes" {...register("licence_classes")} />
                <TextField label="Licence expiry" type="date" required {...register("licence_expiry_date")} error={errors.licence_expiry_date} />
                <TextField label="Date of birth" type="date" hint="Checked against the minimum driving age" {...register("date_of_birth")} />
                <TextField label={`Daily rate (${currency})`} type="number" min="0" {...register("daily_rate")} error={errors.daily_rate} />
                <SelectField
                    label="Branch"
                    placeholder="All / unassigned"
                    options={(branches.data ?? []).map((b) => [b.id, b.name])}
                    {...register("branch_id")}
                />
                {!driver && (
                    <TextField
                        label="Driver app password"
                        type="password"
                        placeholder="At least 8 characters"
                        hint="Creates a login account so the driver can sign into the mobile app."
                        {...register("password")}
                        error={errors.password}
                    />
                )}
                {driver && <SelectField label="Status" options={DRIVER_STATUS} {...register("status")} />}
            </FormGrid>
        </Modal>
    );
}

export default function Drivers() {
    const { can } = useAuth();
    const [status, setStatus] = useState("ALL");
    const [modal, setModal] = useState(null);
    const drivers = useDrivers();
    const all = drivers.data ?? [];
    const rows = all.filter((d) => status === "ALL" || d.status === status);
    const canManage = can("driver.manage");

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Drivers"
                description="Chauffeurs and truck drivers, their licences and availability."
                actions={canManage && <Button variant="primary" icon={UserPlusIcon} onClick={() => setModal({ driver: null })}>Add driver</Button>}
            />
            <SummaryStrip
                loading={drivers.isLoading}
                items={[
                    ["Drivers", all.length],
                    ["Available", all.filter((d) => d.status === "AVAILABLE").length],
                    ["On a job", all.filter((d) => d.status === "ASSIGNED").length],
                    ["On leave", all.filter((d) => d.status === "ON_LEAVE").length],
                ]}
            />
            <Card padded={false}>
                <Tabs className="px-2" value={status} onChange={setStatus} tabs={[["ALL", "All", all.length], ...DRIVER_STATUS.map((s) => [s, label(s), all.filter((d) => d.status === s).length])]} />
                <DataTable
                    query={drivers}
                    rows={rows}
                    empty={<EmptyState icon={UsersIcon} title="No drivers" />}
                    columns={[
                        { key: "n", header: "Name", cell: (d) => <span className="font-semibold">{d.full_name}</span> },
                        { key: "p", header: "Phone", cell: (d) => <span className="tabular">{d.phone}</span> },
                        { key: "c", header: "Classes", cell: (d) => d.licence_classes.join(", ") || "—" },
                        {
                            key: "e",
                            header: "Licence expiry",
                            cell: (d) => {
                                const days = (new Date(d.licence_expiry_date) - new Date()) / 86400000;
                                return (
                                    <span className="flex items-center gap-2">
                                        {fmtDate(d.licence_expiry_date)}
                                        {days < 0 ? <Badge tone="danger">Expired</Badge> : days < 30 ? <Badge tone="warning">{relativeDays(d.licence_expiry_date)}</Badge> : null}
                                    </span>
                                );
                            },
                        },
                        { key: "r", header: "Daily rate", align: "right", cell: (d) => <Money value={d.daily_rate} />, hideOnMobile: true },
                        { key: "app", header: "App account", cell: (d) => (d.user_id ? <Badge tone="green">Linked</Badge> : <span className="text-muted">—</span>), hideOnMobile: true },
                        { key: "s", header: "Status", cell: (d) => <StatusBadge kind="driver" value={d.status} /> },
                        { key: "a", header: "", align: "right", cell: (d) => canManage && <IconButton label="Edit driver" icon={PencilSimpleIcon} onClick={() => setModal({ driver: d })} /> },
                    ]}
                />
            </Card>
            {modal && <DriverModal driver={modal.driver} open onClose={() => setModal(null)} />}
        </>
    );
}
