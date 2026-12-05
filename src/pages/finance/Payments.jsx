import { useState } from "react";
import { ArrowsClockwiseIcon, WalletIcon } from "@phosphor-icons/react";
import PdfButton from "../../components/PdfButton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCustomers, useLookup, usePayments } from "../../hooks/queries.js";
import { verifyPayment } from "../../api/finance.js";
import { fmtDateTime, label } from "../../lib/format.js";
import { PAYMENT_METHOD, PAYMENT_STATUS } from "../../lib/enums.js";
import { Card, Kpi, Mono, Money, PageHeader, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, Select } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

export default function Payments() {
    const { can } = useAuth();
    const [status, setStatus] = useState("ALL");
    const [method, setMethod] = useState("");
    const payments = usePayments();
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const customerById = useLookup(customers.data);
    const verify = useApiMutation((id) => verifyPayment(id), {
        success: (p) => `Payment ${label(p.status).toLowerCase()}`,
        invalidate: ["payments", "invoices", "invoice", "dashboard"],
    });

    const all = [...(payments.data ?? [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const rows = all.filter((p) => (status === "ALL" || p.status === status) && (!method || p.payment_method === method));
    const today = new Date().toDateString();
    const todayIn = all.filter((p) => p.status === "COMPLETED" && new Date(p.paid_at || p.created_at).toDateString() === today).reduce((s, p) => s + Number(p.amount), 0);
    const pending = all.filter((p) => p.status === "PENDING");

    return (
        <>
            <PageHeader overline="Money" title="Payments" description="MoMo, Airtel Money, bank, card and cash receipts. Match them to invoices at the daily close." />
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Kpi featured label="Received today" value={<Money value={todayIn} />} tone="green" icon={WalletIcon} />
                <Kpi label="Pending confirmation" value={pending.length} tone={pending.length ? "amber" : undefined} />
                <Kpi label="Pending amount" value={<Money value={pending.reduce((s, p) => s + Number(p.amount), 0)} />} />
            </div>
            <Card padded={false}>
                <Tabs className="px-2" value={status} onChange={setStatus} tabs={[["ALL", "All", all.length], ...PAYMENT_STATUS.map((s) => [s, label(s), all.filter((p) => p.status === s).length])]} />
                <Toolbar>
                    <Field label="Method">
                        <Select value={method} onChange={(e) => setMethod(e.target.value)} placeholder="All methods" options={PAYMENT_METHOD} className="w-48" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={payments}
                    rows={rows}
                    empty={<EmptyState icon={WalletIcon} title="No payments" />}
                    columns={[
                        { key: "n", header: "Payment", cell: (p) => <Mono>{p.payment_number}</Mono> },
                        { key: "c", header: "Customer", cell: (p) => customerById.get(p.customer_id)?.name ?? "—" },
                        { key: "m", header: "Method", cell: (p) => label(p.payment_method) },
                        { key: "r", header: "Reference", cell: (p) => (p.reference ? <Mono className="text-xs">{p.reference}</Mono> : "—"), hideOnMobile: true },
                        { key: "d", header: "Date", cell: (p) => fmtDateTime(p.paid_at || p.created_at) },
                        { key: "a", header: "Amount", align: "right", cell: (p) => <Money value={p.amount} currency={p.currency} strong /> },
                        { key: "s", header: "Status", cell: (p) => <StatusBadge kind="payment" value={p.status} /> },
                        {
                            key: "v",
                            header: "",
                            align: "right",
                            cell: (p) =>
                                p.status === "PENDING" ? (
                                    <Button size="sm" variant="ghost" icon={ArrowsClockwiseIcon} loading={verify.isPending && verify.variables === p.id} onClick={() => verify.mutate(p.id)}>
                                        Check
                                    </Button>
                                ) : (
                                    p.status === "COMPLETED" && <PdfButton iconOnly path={`/documents/receipts/${p.id}.pdf`} filename={`${p.payment_number}.pdf`}>Receipt PDF</PdfButton>
                                ),
                        },
                    ]}
                />
            </Card>
        </>
    );
}
