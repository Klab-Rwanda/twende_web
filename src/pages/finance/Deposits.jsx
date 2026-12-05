import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUUpLeftIcon, PiggyBankIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useCustomers, useDeposits, useLookup } from "../../hooks/queries.js";
import { refundDeposit } from "../../api/finance.js";
import { fmtDate, label } from "../../lib/format.js";
import { DEPOSIT_STATUS } from "../../lib/enums.js";
import { compact, refundSchema } from "../../validations/schemas.js";
import { Card, Kpi, Mono, Money, PageHeader, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

function RefundModal({ deposit, onClose }) {
    const { currency } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(refundSchema), defaultValues: { amount: deposit.held_amount, reason: "", refund_reference: "" } });
    const save = useApiMutation((d) => refundDeposit(deposit.id, compact(d)), {
        success: "Refund recorded",
        invalidate: ["deposits", "dashboard", "approvals"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open
            onClose={onClose}
            size="sm"
            title={`Refund ${deposit.deposit_number}`}
            description="Refunds above the threshold need Finance or Manager approval (BR-16)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Refund</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <TextField label={`Amount (${currency})`} type="number" min="0" max={deposit.held_amount} required {...register("amount")} error={errors.amount} hint={`Held: ${Number(deposit.held_amount).toLocaleString()}`} />
                <TextareaField label="Reason" required rows={2} {...register("reason")} error={errors.reason} />
                <TextField label="Refund reference" placeholder="MoMo transaction ID" {...register("refund_reference")} />
            </div>
        </Modal>
    );
}

export default function Deposits() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState("ALL");
    const [refund, setRefund] = useState(null);
    const deposits = useDeposits();
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const customerById = useLookup(customers.data);
    const all = [...(deposits.data ?? [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const rows = all.filter((d) => status === "ALL" || d.status === status);
    const sum = (k) => all.reduce((s, d) => s + Number(d[k] || 0), 0);

    return (
        <>
            <PageHeader overline="Money" title="Deposits" description="Held, applied to charges, refunded or forfeited (BIL-04)." />
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Kpi featured label="Held now" value={<Money value={sum("held_amount")} />} icon={PiggyBankIcon} tone="blue" />
                <Kpi label="Applied to charges" value={<Money value={sum("applied_amount")} />} />
                <Kpi label="Refunded" value={<Money value={sum("refunded_amount")} />} />
            </div>
            <Card padded={false}>
                <Tabs className="px-2" value={status} onChange={setStatus} tabs={[["ALL", "All", all.length], ...DEPOSIT_STATUS.map((s) => [s, label(s), all.filter((d) => d.status === s).length])]} />
                <DataTable
                    query={deposits}
                    rows={rows}
                    onRowClick={(d) => navigate(`/rentals/${d.contract_id}`)}
                    empty={<EmptyState icon={PiggyBankIcon} title="No deposits" description="Deposits are recorded on the rental contract." />}
                    columns={[
                        { key: "n", header: "Deposit", cell: (d) => <Mono>{d.deposit_number}</Mono> },
                        { key: "c", header: "Customer", cell: (d) => customerById.get(d.customer_id)?.name ?? "—" },
                        { key: "m", header: "Method", cell: (d) => label(d.payment_method), hideOnMobile: true },
                        { key: "dt", header: "Date", cell: (d) => fmtDate(d.created_at), hideOnMobile: true },
                        { key: "a", header: "Amount", align: "right", cell: (d) => <Money value={d.amount} /> },
                        { key: "h", header: "Held", align: "right", cell: (d) => <Money value={d.held_amount} strong /> },
                        { key: "s", header: "Status", cell: (d) => <StatusBadge kind="deposit" value={d.status} /> },
                        {
                            key: "r",
                            header: "",
                            align: "right",
                            cell: (d) =>
                                can("deposit.manage") &&
                                d.held_amount > 0 && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={ArrowUUpLeftIcon}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setRefund(d);
                                        }}
                                    >
                                        Refund
                                    </Button>
                                ),
                        },
                    ]}
                />
            </Card>
            {refund && <RefundModal deposit={refund} onClose={() => setRefund(null)} />}
        </>
    );
}
