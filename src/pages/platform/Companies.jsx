import { useState } from "react";
import toast from "react-hot-toast";
import { BuildingsIcon, CheckCircleIcon, CopyIcon, EnvelopeSimpleIcon, ProhibitIcon } from "@phosphor-icons/react";
import { useApiMutation, useAllTenants, usePendingCompanies } from "../../hooks/queries.js";
import { approveCompany, resendInvitation, updateTenant } from "../../api/platform.js";
import { fmtDate, label } from "../../lib/format.js";
import { Card, Mono, PageHeader, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";

function InvitationModal({ result, onClose }) {
    const link = `${window.location.origin}/activate?token=${encodeURIComponent(result.invitation_token)}`;
    const copy = async (text) => {
        await navigator.clipboard.writeText(text);
        toast.success("Copied");
    };
    return (
        <Modal open onClose={onClose} title={`${result.company_name}: owner invitation`} description="This one-time code creates the company's first (owner) account." footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
            <div className="flex flex-col gap-4">
                {result.email_sent ? (
                    <Notice tone="success" title="Invitation emailed">Sent to {result.sent_to}. You can also share the code below.</Notice>
                ) : (
                    <Notice tone="warning" title="Email not sent">{result.message}</Notice>
                )}
                <div>
                    <p className="mb-1 text-sm font-semibold text-ink">Invitation code</p>
                    <div className="flex items-center gap-2 rounded-lg bg-sunken p-3">
                        <Mono className="flex-1 break-all">{result.invitation_token}</Mono>
                        <Button size="sm" icon={CopyIcon} onClick={() => copy(result.invitation_token)}>Copy</Button>
                    </div>
                </div>
                <div>
                    <p className="mb-1 text-sm font-semibold text-ink">Or the activation link</p>
                    <div className="flex items-center gap-2 rounded-lg bg-sunken p-3">
                        <span className="flex-1 truncate text-sm text-ink">{link}</span>
                        <Button size="sm" icon={CopyIcon} onClick={() => copy(link)}>Copy</Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export default function Companies() {
    const [tab, setTab] = useState("pending");
    const [invitation, setInvitation] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const pending = usePendingCompanies();
    const tenants = useAllTenants();
    const approve = useApiMutation((id) => approveCompany(id), {
        invalidate: ["pending-companies", "all-tenants"],
        onSuccess: (r) => {
            setConfirm(null);
            setInvitation(r);
        },
    });
    const setStatus = useApiMutation(({ id, status }) => updateTenant(id, { status }), {
        success: "Company status updated",
        invalidate: ["all-tenants", "pending-companies"],
        onSuccess: () => setConfirm(null),
    });
    const resend = useApiMutation((id) => resendInvitation(id), {
        invalidate: ["all-tenants"],
        onSuccess: (r) => setInvitation(r),
    });
    const companies = (tenants.data ?? []).filter((t) => !t.is_platform);

    return (
        <>
            <PageHeader overline="Platform" title="Rental companies" description="Approve new companies and suspend accounts when needed." />
            <SummaryStrip
                loading={tenants.isLoading}
                items={[
                    ["Waiting for approval", (pending.data ?? []).length],
                    ["Active", companies.filter((c) => c.status === "ACTIVE").length],
                    ["Suspended", companies.filter((c) => c.status === "SUSPENDED").length],
                    ["All companies", companies.length],
                ]}
            />
            <Card padded={false}>
                <Tabs className="px-2" value={tab} onChange={setTab} tabs={[["pending", "Waiting for approval", pending.data?.length], ["all", "All companies", companies.length]]} />
                {tab === "pending" ? (
                    <DataTable
                        query={pending}
                        empty={<EmptyState icon={CheckCircleIcon} title="No applications waiting" />}
                        columns={[
                            { key: "n", header: "Company", cell: (t) => <span className="font-semibold">{t.name}</span> },
                            { key: "c", header: "Contact", cell: (t) => (<span className="flex flex-col"><span>{t.contact_phone ?? "—"}</span><span className="text-xs text-muted">{t.contact_email}</span></span>) },
                            { key: "tin", header: "TIN", cell: (t) => t.tin_number ?? "—", hideOnMobile: true },
                            { key: "co", header: "Country", cell: (t) => `${t.country} · ${t.currency}`, hideOnMobile: true },
                            { key: "d", header: "Applied", cell: (t) => fmtDate(t.created_at) },
                            {
                                key: "x",
                                header: "",
                                align: "right",
                                cell: (t) => (
                                    <span className="inline-flex gap-2">
                                        <Button size="sm" variant="ghost" onClick={() => setConfirm({ type: "reject", tenant: t })}>Reject</Button>
                                        <Button size="sm" variant="secondary" icon={CheckCircleIcon} onClick={() => setConfirm({ type: "approve", tenant: t })}>Approve</Button>
                                    </span>
                                ),
                            },
                        ]}
                    />
                ) : (
                    <DataTable
                        query={tenants}
                        rows={companies}
                        empty={<EmptyState icon={BuildingsIcon} title="No companies yet" />}
                        columns={[
                            { key: "n", header: "Company", cell: (t) => <span className="font-semibold">{t.name}</span> },
                            { key: "co", header: "Country", cell: (t) => `${t.country} · ${t.currency}` },
                            { key: "d", header: "Since", cell: (t) => fmtDate(t.created_at), hideOnMobile: true },
                            { key: "s", header: "Status", cell: (t) => <StatusBadge kind="tenant" value={t.status} /> },
                            {
                                key: "x",
                                header: "",
                                align: "right",
                                cell: (t) =>
                                    t.status === "ACTIVE" ? (
                                        <span className="inline-flex gap-2">
                                            {t.owner_invitation_pending && (
                                                <Button size="sm" variant="ghost" icon={EnvelopeSimpleIcon} loading={resend.isPending && resend.variables === t.id} onClick={() => resend.mutate(t.id)}>
                                                    Resend invitation
                                                </Button>
                                            )}
                                            <Button size="sm" variant="danger-outline" icon={ProhibitIcon} onClick={() => setConfirm({ type: "suspend", tenant: t })}>Suspend</Button>
                                        </span>
                                    ) : t.status === "SUSPENDED" ? (
                                        <Button size="sm" variant="ghost" onClick={() => setConfirm({ type: "activate", tenant: t })}>Reactivate</Button>
                                    ) : null,
                            },
                        ]}
                    />
                )}
            </Card>

            <ConfirmDialog
                open={!!confirm}
                onClose={() => setConfirm(null)}
                loading={approve.isPending || setStatus.isPending}
                danger={confirm?.type === "suspend" || confirm?.type === "reject"}
                title={confirm ? `${label(confirm.type)} ${confirm.tenant.name}?` : ""}
                confirmLabel={confirm ? label(confirm.type) : ""}
                onConfirm={() => {
                    const t = confirm.tenant;
                    if (confirm.type === "approve") approve.mutate(t.id);
                    else setStatus.mutate({ id: t.id, status: { reject: "REJECTED", suspend: "SUSPENDED", activate: "ACTIVE" }[confirm.type] });
                }}
            >
                {confirm?.type === "approve" && `Default roles are created and the owner invitation code is emailed to ${confirm.tenant.contact_email || "the company"}.`}
                {confirm?.type === "suspend" && "Everyone at this company is blocked from signing in until reactivated."}
                {confirm?.type === "reject" && "The application is closed. They can apply again."}
                {confirm?.type === "activate" && "Staff can sign in again."}
            </ConfirmDialog>
            {invitation && <InvitationModal result={invitation} onClose={() => setInvitation(null)} />}
        </>
    );
}
