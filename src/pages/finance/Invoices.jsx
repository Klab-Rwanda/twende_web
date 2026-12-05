import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DownloadSimpleIcon, PlusIcon, ReceiptIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCustomers, useInvoices, useLookup } from "../../hooks/queries.js";
import { downloadCsv, fmtDate, label } from "../../lib/format.js";
import { INVOICE_STATUS } from "../../lib/enums.js";
import { Card, Kpi, Mono, Money, PageHeader, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { Field, Input } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";


function aging(invoices) {
    const b = { current: 0, d30: 0, d60: 0, d90: 0 };
    const today = new Date();
    invoices
        .filter((i) => i.balance_due > 0 && i.status !== "VOID")
        .forEach((i) => {
            const days = (today - new Date(i.due_date || i.issue_date)) / 86400000;
            if (days <= 30) b.current += i.balance_due;
            else if (days <= 60) b.d30 += i.balance_due;
            else if (days <= 90) b.d60 += i.balance_due;
            else b.d90 += i.balance_due;
        });
    return b;
}

export default function Invoices() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState("ALL");
    const [q, setQ] = useState("");
    const invoices = useInvoices();
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const customerById = useLookup(customers.data);

    const all = [...(invoices.data ?? [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const term = q.trim().toLowerCase();
    const rows = all
        .filter((i) => status === "ALL" || i.status === status)
        .filter((i) => !term || i.invoice_number.toLowerCase().includes(term) || customerById.get(i.customer_id)?.name.toLowerCase().includes(term));
    const a = aging(all);
    const overdue = (i) => i.balance_due > 0 && i.due_date && new Date(i.due_date) < new Date();

    const exportCsv = () =>
        downloadCsv(
            `twende-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
            [
                { header: "Invoice", value: (i) => i.invoice_number },
                { header: "Type", value: (i) => i.invoice_type },
                { header: "Customer", value: (i) => customerById.get(i.customer_id)?.name },
                { header: "Issued", value: (i) => i.issue_date },
                { header: "Due", value: (i) => i.due_date },
                { header: "Subtotal", value: (i) => i.subtotal },
                { header: "VAT", value: (i) => i.tax_total },
                { header: "Total", value: (i) => i.grand_total },
                { header: "Paid", value: (i) => i.paid_amount },
                { header: "Balance", value: (i) => i.balance_due },
                { header: "Status", value: (i) => i.status },
                { header: "EBM reference", value: (i) => i.ebm_reference },
            ],
            rows
        );

    return (
        <>
            <PageHeader
                overline="Money"
                title="Invoices"
                description="Invoices, credit and debit notes. Issued documents are never edited, only reversed."
                actions={
                    <>
                        {can("report.export", "invoice.create") && <Button icon={DownloadSimpleIcon} onClick={exportCsv} disabled={!rows.length}>Export</Button>}
                        {can("invoice.create") && <ButtonLink to="/finance/invoices/new" variant="primary" icon={PlusIcon}>New invoice</ButtonLink>}
                    </>
                }
            />
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi featured label="0–30 days" value={<Money value={a.current} />} />
                <Kpi label="31–60 days" value={<Money value={a.d30} />} tone={a.d30 ? "amber" : undefined} />
                <Kpi label="61–90 days" value={<Money value={a.d60} />} tone={a.d60 ? "danger" : undefined} />
                <Kpi label="90+ days" value={<Money value={a.d90} />} tone={a.d90 ? "danger" : undefined} />
            </div>
            <Card padded={false}>
                <Tabs className="px-2" value={status} onChange={setStatus} tabs={[["ALL", "All", all.length], ...INVOICE_STATUS.map((s) => [s, label(s), all.filter((i) => i.status === s).length])]} />
                <Toolbar>
                    <Field label="Search" className="w-full sm:w-80">
                        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Invoice number or customer" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={invoices}
                    rows={rows}
                    onRowClick={(i) => navigate(`/finance/invoices/${i.id}`)}
                    empty={<EmptyState icon={ReceiptIcon} title="No invoices" description="Final bills are created automatically when vehicles are returned." />}
                    columns={[
                        { key: "no", header: "Invoice", cell: (i) => <Mono>{i.invoice_number}</Mono> },
                        { key: "t", header: "Type", cell: (i) => label(i.invoice_type), hideOnMobile: true },
                        { key: "c", header: "Customer", cell: (i) => customerById.get(i.customer_id)?.name ?? "—" },
                        { key: "d", header: "Issued", cell: (i) => fmtDate(i.issue_date), hideOnMobile: true },
                        { key: "due", header: "Due", cell: (i) => <span className={overdue(i) ? "font-semibold text-danger" : ""}>{fmtDate(i.due_date)}</span>, hideOnMobile: true },
                        { key: "tot", header: "Total", align: "right", cell: (i) => <Money value={i.grand_total} /> },
                        { key: "bal", header: "Balance", align: "right", cell: (i) => <Money value={i.balance_due} strong={i.balance_due > 0} /> },
                        { key: "st", header: "Status", cell: (i) => <StatusBadge kind="invoice" value={i.status} /> },
                    ]}
                />
            </Card>
        </>
    );
}
