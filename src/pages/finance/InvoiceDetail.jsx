import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowsSplitIcon, DeviceMobileIcon, PrinterIcon } from "@phosphor-icons/react";
import PdfButton from "../../components/PdfButton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCustomer, useInvoice, usePayments } from "../../hooks/queries.js";
import { splitInvoice } from "../../api/finance.js";
import { fmtDate, fmtDateTime, label } from "../../lib/format.js";
import { Card, CardHeader, DescriptionList, Mono, Money, PageHeader, StatusBadge, Wordmark } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Spinner } from "../../components/ui/Feedback.jsx";
import CustomerPicker from "../../components/CustomerPicker.jsx";
import MomoRequest from "./MomoRequest.jsx";

function SplitBillModal({ inv, onClose }) {
    const navigate = useNavigate();
    const [secondCustomer, setSecondCustomer] = useState(null);
    const [selected, setSelected] = useState(() => new Set());
    const toggle = (lineId) =>
        setSelected((s) => {
            const next = new Set(s);
            if (next.has(lineId)) next.delete(lineId);
            else next.add(lineId);
            return next;
        });
    const run = useApiMutation(
        () => splitInvoice(inv.id, { second_customer_id: secondCustomer.id, line_ids: Array.from(selected) }),
        {
            success: (r) => `Bill split · Created ${r.new_invoice_number}`,
            invalidate: ["invoice", "invoices"],
            onSuccess: (r) => {
                onClose();
                navigate(`/finance/invoices/${r.new_invoice_id}`);
            },
        }
    );
    const valid = secondCustomer && secondCustomer.id !== inv.customer_id && selected.size > 0 && selected.size < (inv.lines?.length ?? 0);

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title="Split bill (BIL-10)"
            description="Move selected lines (e.g. fuel or fines) onto a separate invoice for a second payer."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={run.isPending} disabled={!valid} onClick={() => run.mutate()}>
                        Split invoice
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <CustomerPicker label="Second customer / payer" value={secondCustomer} onChange={setSecondCustomer} />
                <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
                    {(inv.lines ?? []).map((l) => (
                        <label key={l.id} className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm">
                            <Checkbox label={l.description} checked={selected.has(l.id)} onChange={() => toggle(l.id)} />
                            <Money value={l.line_total} strong />
                        </label>
                    ))}
                </div>
            </div>
        </Modal>
    );
}

export default function InvoiceDetail() {
    const { id } = useParams();
    const { can, tenant } = useAuth();
    const [momo, setMomo] = useState(false);
    const [splitOpen, setSplitOpen] = useState(false);
    const invoice = useInvoice(id);
    const inv = invoice.data;
    const customer = useCustomer(inv?.customer_id, { enabled: !!inv && can("customer.view") });
    const payments = usePayments({ customer_id: inv?.customer_id }, { enabled: !!inv && can("payment.view") });

    if (invoice.isLoading) return <Spinner />;
    if (invoice.isError) return <ErrorState error={invoice.error} onRetry={invoice.refetch} />;

    const canCollect = inv.balance_due > 0 && inv.status !== "VOID" && can("payment.create") && customer.data;

    return (
        <>
            <Link to="/finance/invoices" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink print:hidden">
                <ArrowLeftIcon className="size-4" /> Invoices
            </Link>
            <PageHeader
                overline={label(inv.invoice_type)}
                title={<Mono className="!text-[28px] !font-extrabold">{inv.invoice_number}</Mono>}
                actions={
                    <div className="flex gap-2 print:hidden">
                        <Button variant="ghost" icon={PrinterIcon} onClick={() => window.print()}>Print</Button>
                        <PdfButton path={`/documents/invoices/${inv.id}.pdf`} filename={`${inv.invoice_number}.pdf`}>Download PDF</PdfButton>
                        {can("invoice.update") && (inv.lines?.length ?? 0) > 1 && inv.status !== "VOID" && inv.status !== "PAID" && (
                            <Button variant="secondary" icon={ArrowsSplitIcon} onClick={() => setSplitOpen(true)}>Split bill</Button>
                        )}
                        {canCollect && <Button variant="primary" icon={DeviceMobileIcon} onClick={() => setMomo(true)}>Send MoMo request</Button>}
                    </div>
                }
            >
                <div className="mt-2"><StatusBadge kind="invoice" value={inv.status} /></div>
            </PageHeader>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2" padded={false}>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-4 md:p-6">
                        <div>
                            <Wordmark />
                            <p className="mt-1 text-sm text-muted">{tenant?.name}</p>
                        </div>
                        <div className="text-right text-sm">
                            <p className="text-muted">Billed to</p>
                            <p className="font-semibold text-ink">{customer.data?.name ?? "—"}</p>
                            {customer.data?.tin_number && <p className="text-muted">TIN {customer.data.tin_number}</p>}
                        </div>
                    </div>
                    <DataTable
                        rows={inv.lines ?? []}
                        empty={<EmptyState title="No lines" className="py-8" />}
                        columns={[
                            { key: "d", header: "Description", cell: (l) => (<span><span className="block text-ink">{l.description}</span><span className="text-xs text-muted">{label(l.line_type)}</span></span>) },
                            { key: "q", header: "Qty", align: "right", cell: (l) => Number(l.quantity).toLocaleString() },
                            { key: "u", header: "Unit price", align: "right", cell: (l) => <Money value={l.unit_price} /> },
                            { key: "t", header: "VAT", align: "right", cell: (l) => <Money value={l.tax_amount} />, hideOnMobile: true },
                            { key: "l", header: "Amount", align: "right", cell: (l) => <Money value={l.line_total} strong /> },
                        ]}
                    />
                    <dl className="ml-auto flex max-w-sm flex-col gap-2 border-t border-line p-5 text-sm md:p-6">
                        {[
                            ["Subtotal", inv.subtotal],
                            ["Discount", -inv.discount_total],
                            ["VAT", inv.tax_total],
                        ].map(([k, v]) => (
                            <div key={k} className="flex justify-between gap-6"><dt className="text-muted">{k}</dt><dd className="tabular text-ink"><Money value={v} /></dd></div>
                        ))}
                        <div className="flex justify-between gap-6 border-t border-line pt-2"><dt className="font-semibold text-ink">Total</dt><dd className="t-amount text-ink"><Money value={inv.grand_total} /></dd></div>
                        <div className="flex justify-between gap-6"><dt className="text-muted">Paid</dt><dd className="tabular text-success"><Money value={inv.paid_amount} /></dd></div>
                        <div className="flex justify-between gap-6"><dt className="font-semibold text-ink">Balance due</dt><dd className={`t-amount ${inv.balance_due > 0 ? "text-danger" : "text-ink"}`}><Money value={inv.balance_due} /></dd></div>
                    </dl>
                </Card>

                <div className="flex flex-col gap-6">
                    <Card tone="navy">
                        <div className="mb-5">
                            <p className="flex items-center gap-2 text-[13px] text-muted">
                                <span className="size-1.5 rounded-full bg-amber" aria-hidden />
                                Balance due
                            </p>
                            <p className="t-kpi mt-2 text-ink"><Money value={inv.balance_due} /></p>
                        </div>
                        <DescriptionList
                            cols={1}
                            items={[
                                ["Issued", fmtDate(inv.issue_date)],
                                ["Due", fmtDate(inv.due_date)],
                                inv.contract_id && ["Rental", <Link key="c" to={`/rentals/${inv.contract_id}`} className="text-link hover:underline">Open contract</Link>],
                                ["Notes", inv.notes],
                            ]}
                        />
                    </Card>
                    <Card>
                        <CardHeader title="RRA EBM" description="Certified electronic invoice (BIL-09)." />
                        <DescriptionList
                            cols={1}
                            items={[
                                ["Status", inv.ebm_status ? label(inv.ebm_status) : "Not submitted"],
                                ["Reference", inv.ebm_reference && <Mono>{inv.ebm_reference}</Mono>],
                                ["Signature", inv.ebm_signature && <Mono className="break-all text-xs">{inv.ebm_signature}</Mono>],
                            ]}
                        />
                    </Card>
                    {can("payment.view") && (
                        <Card>
                            <CardHeader title="Customer payments" />
                            {(payments.data ?? []).length === 0 ? (
                                <p className="text-sm text-muted">No payments yet.</p>
                            ) : (
                                <ul className="flex flex-col gap-2">
                                    {payments.data.slice(0, 8).map((p) => (
                                        <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                                            <span>
                                                <Money value={p.amount} currency={p.currency} strong />
                                                <span className="block text-xs text-muted">{label(p.payment_method)} · {fmtDateTime(p.paid_at || p.created_at)}</span>
                                            </span>
                                            <StatusBadge kind="payment" value={p.status} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    )}
                </div>
            </div>
            {momo && <MomoRequest open onClose={() => setMomo(false)} customer={customer.data} amount={inv.balance_due} invoiceId={inv.id} />}
            {splitOpen && <SplitBillModal inv={inv} onClose={() => setSplitOpen(false)} />}
        </>
    );
}
