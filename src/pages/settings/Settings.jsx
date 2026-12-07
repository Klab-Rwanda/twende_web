import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    BuildingsIcon,
    CreditCardIcon,
    ScalesIcon,
    MapPinIcon,
    PencilSimpleIcon,
    PlusIcon,
    ShieldCheckIcon,
    TrashIcon,
    UserPlusIcon,
    UsersIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBranches, usePermissionCatalog, useRoles, useTenant, useUsers } from "../../hooks/queries.js";
import * as company from "../../api/company.js";
import { apiError } from "../../lib/http.js";
import { fmtDate, label } from "../../lib/format.js";
import { USER_STATUS } from "../../lib/enums.js";
import { branchSchema, compact, tenantSchema, userSchema } from "../../validations/schemas.js";
import { Badge, Card, CardHeader, PageHeader, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, SelectField, TextField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";
import PoliciesTab from "./PoliciesTab.jsx";


function CompanyTab() {
    const { reload } = useAuth();
    const tenant = useTenant();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm({ resolver: zodResolver(tenantSchema) });
    useEffect(() => {
        const t = tenant.data;
        if (t)
            reset({
                name: t.name,
                contact_email: t.contact_email ?? "",
                contact_phone: t.contact_phone ?? "",
                tin_number: t.tin_number ?? "",
                country: t.country,
                currency: t.currency,
                vat_rate: Math.round((t.tax_settings?.vat_rate ?? 0.18) * 10000) / 100,
                vat_inclusive: !!t.tax_settings?.vat_inclusive,
            });
    }, [tenant.data, reset]);
    const save = useApiMutation(
        ({ vat_rate, vat_inclusive, ...d }, tenantId) =>
            company.updateTenant(tenantId, compact({ ...d, tax_settings: { ...(tenant.data.tax_settings ?? {}), vat_rate: (vat_rate ?? 18) / 100, vat_inclusive: !!vat_inclusive } })),
        { success: "Company settings saved", invalidate: ["tenant"], onSuccess: () => reload() }
    );
    const countryOptions = Array.from(
        new Set(["Rwanda", "Uganda", "Kenya", "Tanzania", "Burundi", "DR Congo", tenant.data?.country].filter(Boolean))
    ).map((c) => [c, c]);
    if (tenant.isLoading) return <Spinner />;
    if (tenant.isError) return <ErrorState error={tenant.error} onRetry={tenant.refetch} />;
    return (
        <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-col gap-6 p-4 md:p-6" noValidate>
            <FormGrid>
                <TextField label="Company name" required {...register("name")} error={errors.name} />
                <TextField label="TIN (RRA)" {...register("tin_number")} />
                <TextField label="Contact email" type="email" {...register("contact_email")} error={errors.contact_email} />
                <TextField label="Contact phone" type="tel" {...register("contact_phone")} />
                <SelectField label="Country" options={countryOptions} {...register("country")} />
                <SelectField label="Currency" options={["RWF", "USD", "UGX", "KES", "TZS", "BIF"].map((c) => [c, c])} {...register("currency")} />
            </FormGrid>
            <div className="border-t border-line pt-6">
                <h3 className="t-h4">Tax</h3>
                <p className="mb-4 text-sm text-muted">Taxes are configurable per company. Rwanda VAT is 18% by default.</p>
                <FormGrid>
                    <TextField label="VAT rate (%)" type="number" min="0" max="100" step="0.01" {...register("vat_rate")} error={errors.vat_rate} />
                    <div className="flex items-end pb-2">
                        <Checkbox label="Prices include VAT" {...register("vat_inclusive")} />
                    </div>
                </FormGrid>
            </div>
            <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>Save settings</Button>
            </div>
        </form>
    );
}


function BranchModal({ branch, onClose }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(branchSchema),
        defaultValues: branch
            ? { name: branch.name, address: branch.address, latitude: branch.latitude ?? "", longitude: branch.longitude ?? "", opening_hours: branch.opening_hours?.text ?? "" }
            : { name: "", address: "", latitude: "", longitude: "", opening_hours: "" },
    });
    const save = useApiMutation(
        ({ opening_hours, ...d }, tenantId) => {
            const body = compact({ ...d, opening_hours: opening_hours ? { text: opening_hours } : {} });
            return branch ? company.updateBranch(tenantId, branch.id, body) : company.createBranch(tenantId, body);
        },
        { success: "Branch saved", invalidate: ["branches"], onSuccess: onClose }
    );
    return (
        <Modal
            open
            onClose={onClose}
            title={branch ? "Edit branch" : "New branch"}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save branch</Button>
                </>
            }
        >
            <FormGrid>
                <TextField label="Name" required placeholder="Kigali HQ" {...register("name")} error={errors.name} />
                <TextField label="Address" required {...register("address")} error={errors.address} />
                <TextField label="Latitude" type="number" step="any" {...register("latitude")} error={errors.latitude} />
                <TextField label="Longitude" type="number" step="any" {...register("longitude")} error={errors.longitude} />
                <TextField label="Opening hours" placeholder="Mon–Sat 08:00–18:00" className="sm:col-span-2" {...register("opening_hours")} />
            </FormGrid>
        </Modal>
    );
}

function BranchesTab() {
    const { can } = useAuth();
    const [modal, setModal] = useState(null);
    const branches = useBranches();
    const remove = useApiMutation((id, tenantId) => company.deleteBranch(tenantId, id), { success: "Branch deleted", invalidate: ["branches"], onSuccess: () => setModal(null) });
    return (
        <>
            {can("branch.create") && (
                <div className="flex justify-end border-b border-line p-3">
                    <Button size="sm" variant="secondary" icon={PlusIcon} onClick={() => setModal({ branch: null })}>New branch</Button>
                </div>
            )}
            <DataTable
                query={branches}
                empty={<EmptyState icon={MapPinIcon} title="No branches yet" description="Add at least one branch before registering vehicles." />}
                columns={[
                    { key: "n", header: "Branch", cell: (b) => <span className="font-semibold">{b.name}</span> },
                    { key: "a", header: "Address", cell: (b) => b.address },
                    { key: "h", header: "Hours", cell: (b) => b.opening_hours?.text ?? "—", hideOnMobile: true },
                    { key: "d", header: "Since", cell: (b) => fmtDate(b.created_at), hideOnMobile: true },
                    {
                        key: "x",
                        header: "",
                        align: "right",
                        cell: (b) => (
                            <span className="inline-flex">
                                {can("branch.update") && <IconButton label="Edit branch" icon={PencilSimpleIcon} onClick={() => setModal({ branch: b })} />}
                                {can("branch.delete") && <IconButton label="Delete branch" icon={TrashIcon} onClick={() => setModal({ remove: b })} />}
                            </span>
                        ),
                    },
                ]}
            />
            {modal && "branch" in modal && <BranchModal branch={modal.branch} onClose={() => setModal(null)} />}
            <ConfirmDialog open={!!modal?.remove} onClose={() => setModal(null)} onConfirm={() => remove.mutate(modal.remove.id)} loading={remove.isPending} danger title="Delete this branch?" confirmLabel="Delete">
                {modal?.remove?.name} will be removed. Branches with vehicles or staff can't be deleted.
            </ConfirmDialog>
        </>
    );
}

// ── Users (ADM-03) ───────────────────────────────────────────────────────
function RoleAndBranchPicker({ roles, branches, roleIds, branchIds, onRoles, onBranches, error }) {
    const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    return (
        <div className="grid gap-6 sm:grid-cols-2">
            <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Roles</legend>
                <div className="flex flex-col gap-2">
                    {roles.map((r) => (
                        <Checkbox key={r.id} label={r.name} description={r.description} checked={roleIds.includes(r.id)} onChange={() => onRoles(toggle(roleIds, r.id))} />
                    ))}
                </div>
                {error && <p className="mt-1 text-sm text-danger">{error.message}</p>}
            </fieldset>
            <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Branches they can see</legend>
                <div className="flex flex-col gap-2">
                    {branches.map((b) => (
                        <Checkbox key={b.id} label={b.name} checked={branchIds.includes(b.id)} onChange={() => onBranches(toggle(branchIds, b.id))} />
                    ))}
                    {branches.length === 0 && <p className="text-sm text-muted">No branches yet.</p>}
                </div>
                <p className="mt-2 text-xs text-muted">Roles with “all branches” access see every branch anyway.</p>
            </fieldset>
        </div>
    );
}

const STAFF_ONLY = (r) => !["CUSTOMER"].includes(r.code);

function NewUserModal({ roles, branches, onClose }) {
    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors },
    } = useForm({ resolver: zodResolver(userSchema), defaultValues: { name: "", phone: "", email: "", password: "", branch_id: "", role_ids: [], branch_ids: [] } });
    const [roleIds, branchIds] = useWatch({ control, name: ["role_ids", "branch_ids"] });
    const save = useApiMutation((d, tenantId) => company.createUser(tenantId, compact(d)), {
        success: (u) => `${u.name} can now sign in`,
        invalidate: ["users"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title="Add a staff member"
            description="Share the password with them; they can change it from My account."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Create account</Button>
                </>
            }
        >
            <div className="flex flex-col gap-6">
                <FormGrid>
                    <TextField label="Full name" required {...register("name")} error={errors.name} />
                    <TextField label="Phone" type="tel" required {...register("phone")} error={errors.phone} />
                    <TextField label="Email" type="email" {...register("email")} error={errors.email} />
                    <TextField label="Temporary password" type="password" autoComplete="new-password" required {...register("password")} error={errors.password} />
                    <SelectField label="Home branch" placeholder="None" options={branches.map((b) => [b.id, b.name])} {...register("branch_id")} />
                </FormGrid>
                <RoleAndBranchPicker
                    roles={roles}
                    branches={branches}
                    roleIds={roleIds}
                    branchIds={branchIds}
                    onRoles={(v) => setValue("role_ids", v, { shouldValidate: true })}
                    onBranches={(v) => setValue("branch_ids", v)}
                    error={errors.role_ids}
                />
            </div>
        </Modal>
    );
}

function EditUserModal({ user, roles, branches, onClose }) {
    const { tenantId } = useAuth();
    const queryClient = useQueryClient();
    const current = useQuery({
        queryKey: ["user-access", user.id],
        queryFn: async () => ({
            roles: (await company.getUserRoles(tenantId, user.id)).map((r) => r.id),
            branches: await company.getUserBranches(tenantId, user.id),
        }),
    });
    const [status, setStatus] = useState(user.status);
    const [home, setHome] = useState(user.branch_id ?? "");
    // Edits start from the server's current access until changed.
    const [editedRoles, setRoleIds] = useState(null);
    const [editedBranches, setBranchIds] = useState(null);
    const roleIds = editedRoles ?? current.data?.roles ?? null;
    const branchIds = editedBranches ?? current.data?.branches ?? [];
    const [saving, setSaving] = useState(false);

    const save = async () => {
        if (!roleIds?.length) return toast.error("Keep at least one role.");
        setSaving(true);
        try {
            await company.updateUser(tenantId, user.id, compact({ status, branch_id: home || null }));
            const before = new Set(current.data.roles);
            const after = new Set(roleIds);
            for (const id of roleIds) if (!before.has(id)) await company.addUserRole(tenantId, user.id, id);
            for (const id of current.data.roles) if (!after.has(id)) await company.removeUserRole(tenantId, user.id, id);
            await company.setUserBranches(tenantId, user.id, branchIds);
            toast.success("Access updated. It applies on their next request.");
            queryClient.invalidateQueries({ queryKey: ["users"] });
            queryClient.invalidateQueries({ queryKey: ["user-access", user.id] });
            onClose();
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title={user.name}
            description={user.phone}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={saving} onClick={save} disabled={roleIds === null}>Save access</Button>
                </>
            }
        >
            {current.isError ? (
                <ErrorState error={current.error} onRetry={current.refetch} />
            ) : current.isLoading || roleIds === null ? (
                <Spinner />
            ) : (
                <div className="flex flex-col gap-6">
                    <FormGrid>
                        <SelectField label="Status" options={USER_STATUS} value={status} onChange={(e) => setStatus(e.target.value)} hint="Suspending signs them out everywhere." />
                        <SelectField label="Home branch" placeholder="None" options={branches.map((b) => [b.id, b.name])} value={home} onChange={(e) => setHome(e.target.value)} />
                    </FormGrid>
                    <RoleAndBranchPicker roles={roles} branches={branches} roleIds={roleIds} branchIds={branchIds} onRoles={setRoleIds} onBranches={setBranchIds} />
                </div>
            )}
        </Modal>
    );
}

function UsersTab() {
    const { can, user: me } = useAuth();
    const [modal, setModal] = useState(null);
    const users = useUsers();
    const roles = useRoles();
    const branches = useBranches({ enabled: can("branch.view") });
    const staffRoles = (roles.data ?? []).filter(STAFF_ONLY);
    return (
        <>
            {can("user.create") && (
                <div className="flex justify-end border-b border-line p-3">
                    <Button size="sm" variant="secondary" icon={UserPlusIcon} onClick={() => setModal("new")} disabled={!roles.data}>Add staff member</Button>
                </div>
            )}
            <DataTable
                query={users}
                empty={<EmptyState icon={UsersIcon} title="No users" />}
                columns={[
                    { key: "n", header: "Name", cell: (u) => (<span className="font-semibold">{u.name}{u.id === me?.id && <Badge className="ml-2">You</Badge>}</span>) },
                    { key: "p", header: "Phone", cell: (u) => <span className="tabular">{u.phone}</span> },
                    { key: "e", header: "Email", cell: (u) => u.email ?? "—", hideOnMobile: true },
                    { key: "b", header: "Home branch", cell: (u) => (branches.data ?? []).find((b) => b.id === u.branch_id)?.name ?? "—", hideOnMobile: true },
                    { key: "2", header: "2FA", cell: (u) => (u.two_factor_enabled ? <Badge tone="green">On</Badge> : <span className="text-muted">Off</span>), hideOnMobile: true },
                    { key: "s", header: "Status", cell: (u) => <StatusBadge kind="user" value={u.status} /> },
                    { key: "x", header: "", align: "right", cell: (u) => can("user.update") && u.id !== me?.id && <IconButton label="Edit access" icon={PencilSimpleIcon} onClick={() => setModal({ user: u })} /> },
                ]}
            />
            {modal === "new" && <NewUserModal roles={staffRoles} branches={branches.data ?? []} onClose={() => setModal(null)} />}
            {modal?.user && <EditUserModal user={modal.user} roles={staffRoles} branches={branches.data ?? []} onClose={() => setModal(null)} />}
        </>
    );
}


function RolesTab() {
    const { tenantId } = useAuth();
    const queryClient = useQueryClient();
    const roles = useRoles();
    const catalog = usePermissionCatalog();
    const [roleId, setRoleId] = useState(null);
    const selected = roleId ?? roles.data?.[0]?.id;
    const granted = useQuery({
        queryKey: ["role-permissions", selected],
        queryFn: () => company.getRolePermissions(tenantId, selected),
        enabled: !!selected,
    });
    const [busy, setBusy] = useState(null);
    const [pendingRevoke, setPendingRevoke] = useState(null);
    const has = useMemo(() => new Set((granted.data ?? []).map((p) => p.id)), [granted.data]);
    const groups = useMemo(() => {
        const m = new Map();
        (catalog.data ?? []).forEach((p) => m.set(p.resource, [...(m.get(p.resource) ?? []), p]));
        return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
    }, [catalog.data]);
    const role = (roles.data ?? []).find((r) => r.id === selected);

    const runToggle = async (perm, revoking) => {
        setBusy(perm.id);
        try {
            if (revoking) await company.revokePermission(tenantId, selected, perm.id);
            else await company.grantPermission(tenantId, selected, perm.id);
            await queryClient.invalidateQueries({ queryKey: ["role-permissions", selected] });
            toast.success(revoking ? `Revoked ${perm.description || perm.key}` : `Granted ${perm.description || perm.key}`);
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setBusy(null);
            setPendingRevoke(null);
        }
    };

    const toggle = (perm) => {
        if (has.has(perm.id)) {
            setPendingRevoke(perm);
            return;
        }
        runToggle(perm, false);
    };

    if (roles.isLoading || catalog.isLoading) return <Spinner />;
    if (catalog.isError) return <div className="p-4"><Notice tone="danger">{apiError(catalog.error)}</Notice></div>;

    return (
        <div className="grid gap-0 md:grid-cols-[240px_minmax(0,1fr)]">
            <ul className="flex gap-1 overflow-x-auto border-b border-line p-2 md:flex-col md:border-r md:border-b-0">
                {(roles.data ?? []).map((r) => (
                    <li key={r.id}>
                        <button
                            type="button"
                            aria-current={r.id === selected ? "true" : undefined}
                            onClick={() => setRoleId(r.id)}
                            className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold whitespace-nowrap cursor-pointer ${r.id === selected ? "bg-ink text-ink-inverse" : "text-ink hover:bg-sunken"}`}
                        >
                            {r.name}
                        </button>
                    </li>
                ))}
            </ul>
            <div className="p-4 md:p-6">
                {role && (
                    <CardHeader title={role.name} description={`${role.description ?? ""} · Main device: ${label(role.primary_device)}`} />
                )}
                <Notice tone="info" className="mb-4">Changes apply immediately to everyone with this role. The server checks every permission on every request.</Notice>
                {granted.isLoading ? (
                    <Spinner />
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {groups.map(([resource, perms]) => (
                            <Card key={resource} className="shadow-none">
                                <p className="t-overline mb-3 text-muted">{label(resource)}</p>
                                <div className="flex flex-col gap-2">
                                    {perms.map((p) => (
                                        <Checkbox key={p.id} label={p.description || p.key} description={p.key} checked={has.has(p.id)} disabled={busy === p.id} onChange={() => toggle(p)} />
                                    ))}
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
            <ConfirmDialog
                open={!!pendingRevoke}
                onClose={() => setPendingRevoke(null)}
                onConfirm={() => runToggle(pendingRevoke, true)}
                loading={busy === pendingRevoke?.id}
                danger
                title={`Revoke permission from ${role?.name ?? "role"}?`}
                confirmLabel="Revoke"
            >
                Staff with this role will immediately lose access to <strong>{pendingRevoke?.description || pendingRevoke?.key}</strong>.
            </ConfirmDialog>
        </div>
    );
}

function SubscriptionTab() {
    const { tenantId, can } = useAuth();
    const [pendingPlan, setPendingPlan] = useState(null);
    const sub = useQuery({ queryKey: ["subscription", tenantId], queryFn: () => company.getSubscription(tenantId), enabled: !!tenantId });
    const update = useApiMutation((body) => company.updateSubscription(tenantId, body), {
        success: "Subscription updated",
        invalidate: ["subscription", "tenant"],
        onSuccess: () => setPendingPlan(null),
    });
    if (sub.isLoading) return <Spinner />;
    if (sub.isError) return <div className="p-4"><Notice tone="danger">{apiError(sub.error)}</Notice></div>;
    const d = sub.data;
    const meters = [
        ["Vehicles", d.usage.vehicles, d.current.max_vehicles],
        ["Staff users", d.usage.users, d.current.max_users],
        ["Branches", d.usage.branches, d.current.max_branches],
        ["Bookings this month", d.usage.bookings_this_month, null],
    ];
    const formatPrice = (p) =>
        p.monthly_price_rwf != null
            ? `RWF ${Number(p.monthly_price_rwf).toLocaleString()}`
            : `$${Number(p.monthly_price_usd ?? 0).toLocaleString()}`;
    return (
        <div className="flex flex-col gap-6 p-4 md:p-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {meters.map(([lbl, used, max]) => (
                    <Card key={lbl} className="shadow-none">
                        <p className="text-xs text-muted">{lbl}</p>
                        <p className="t-kpi mt-1 tabular text-ink">
                            {used}
                            {max != null && <span className="text-sm font-normal text-muted"> / {max}</span>}
                        </p>
                    </Card>
                ))}
            </div>
            <div>
                <CardHeader title="Plans" description={`Current cycle: ${label(d.billing_cycle)}`} />
                <div className="grid gap-4 md:grid-cols-3">
                    {d.plans.map((p) => {
                        const active = p.key === d.plan;
                        return (
                            <Card key={p.key} className={`flex flex-col justify-between gap-4 shadow-none ${active ? "border-focus ring-2 ring-focus/15" : ""}`}>
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="t-h4 text-ink">{p.name}</p>
                                        {active && <Badge tone="green">Current</Badge>}
                                    </div>
                                    <p className="t-kpi mt-2 tabular text-ink">{formatPrice(p)}<span className="text-sm font-normal text-muted"> / mo</span></p>
                                    <ul className="mt-3 flex flex-col gap-1 text-xs text-muted">
                                        <li>{p.max_vehicles ? `Up to ${p.max_vehicles} vehicles` : "Unlimited vehicles"}</li>
                                        <li>{p.max_users ? `Up to ${p.max_users} users` : "Unlimited users"}</li>
                                        <li>{p.max_branches ? `Up to ${p.max_branches} branches` : "Unlimited branches"}</li>
                                    </ul>
                                </div>
                                {can("tenant.manage") && (
                                    <Button
                                        variant={active ? "secondary" : "primary"}
                                        disabled={active}
                                        loading={update.isPending && pendingPlan?.key === p.key}
                                        onClick={() => setPendingPlan(p)}
                                    >
                                        {active ? "Active plan" : `Switch to ${p.name}`}
                                    </Button>
                                )}
                            </Card>
                        );
                    })}
                </div>
            </div>
            <ConfirmDialog
                open={!!pendingPlan}
                onClose={() => setPendingPlan(null)}
                onConfirm={() => update.mutate({ plan: pendingPlan.key })}
                loading={update.isPending}
                title={`Switch to ${pendingPlan?.name ?? ""}?`}
                confirmLabel="Confirm switch"
            >
                {pendingPlan && (
                    <p>
                        Your billing plan changes to <strong>{pendingPlan.name}</strong> ({formatPrice(pendingPlan)} / mo) and applies immediately.
                    </p>
                )}
            </ConfirmDialog>
        </div>
    );
}

export default function Settings() {
    const { can, isPlatformAdmin } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const tabs = [
        !isPlatformAdmin && can("tenant.view", "tenant.manage") && ["company", "Company and tax", BuildingsIcon],
        !isPlatformAdmin && can("tenant.view", "tenant.manage") && ["policies", "Policies", ScalesIcon],
        !isPlatformAdmin && can("tenant.view", "tenant.manage") && ["subscription", "Subscription and usage", CreditCardIcon],
        !isPlatformAdmin && can("branch.view") && ["branches", "Branches", MapPinIcon],
        can("user.view") && ["users", isPlatformAdmin ? "Platform users" : "Users", UsersIcon],
        can("role.manage") && ["roles", "Roles and permissions", ShieldCheckIcon],
    ].filter(Boolean);
    const paramTab = searchParams.get("tab");
    const validKeys = new Set(tabs.map(([k]) => k));
    const tab = paramTab && validKeys.has(paramTab) ? paramTab : tabs[0]?.[0];
    const setTab = (next) => setSearchParams({ tab: next }, { replace: true });

    return (
        <>
            <PageHeader overline="Settings" title={isPlatformAdmin ? "Platform users" : "Company settings"} description="Company profile, branches, staff accounts and what each role can do." />
            <Card padded={false}>
                <Tabs className="px-2" value={tab} onChange={setTab} tabs={tabs.map(([k, l]) => [k, l])} />
                {tab === "company" && <CompanyTab />}
                {tab === "policies" && <PoliciesTab />}
                {tab === "subscription" && <SubscriptionTab />}
                {tab === "branches" && <BranchesTab />}
                {tab === "users" && <UsersTab />}
                {tab === "roles" && <RolesTab />}
            </Card>
        </>
    );
}
