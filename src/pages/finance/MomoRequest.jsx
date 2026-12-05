import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowsClockwiseIcon, DeviceMobileIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation } from "../../hooks/queries.js";
import { initiatePayment, verifyPayment } from "../../api/finance.js";
import { money } from "../../lib/format.js";
import { MOMO_METHODS } from "../../lib/enums.js";
import { momoSchema } from "../../validations/schemas.js";
import { Button } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import { StatusBadge } from "../../components/ui/Display.jsx";


export default function MomoRequest({ open, onClose, customer, amount, invoiceId, depositId }) {
    const { currency } = useAuth();
    const [payment, setPayment] = useState(null);
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(momoSchema),
        defaultValues: { payment_method: "MTN_MOMO", phone_number: customer?.phone ?? "", amount, customer_email: customer?.email ?? "" },
    });
    const send = useApiMutation(
        (d) =>
            initiatePayment({
                ...d,
                customer_id: customer.id,
                customer_name: customer.name,
                currency,
                invoice_id: invoiceId,
                deposit_id: depositId,
                redirect_url: window.location.href,
            }),
        { success: "Payment request sent to the customer's phone", invalidate: ["payments"], onSuccess: setPayment }
    );
    const verify = useApiMutation(() => verifyPayment(payment.payment_id), {
        invalidate: ["payments", "invoice", "invoices", "customer", "dashboard"],
        onSuccess: (p) => setPayment((prev) => ({ ...prev, status: p.status })),
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Send a MoMo request"
            description="The customer approves the payment on their phone. Status is confirmed by the provider."
            footer={
                payment ? (
                    <>
                        <Button variant="ghost" onClick={onClose}>Close</Button>
                        <Button variant="primary" icon={ArrowsClockwiseIcon} loading={verify.isPending} onClick={() => verify.mutate()}>Check status</Button>
                    </>
                ) : (
                    <>
                        <Button variant="ghost" onClick={onClose}>Cancel</Button>
                        <Button variant="primary" icon={DeviceMobileIcon} loading={send.isPending} onClick={handleSubmit((d) => send.mutate(d))}>Send request</Button>
                    </>
                )
            }
        >
            {payment ? (
                <div className="flex flex-col gap-4">
                    <Notice tone={payment.status === "COMPLETED" ? "success" : payment.status === "FAILED" ? "danger" : "info"} title={`${money(payment.amount, payment.currency)} · ${payment.payment_number}`}>
                        {payment.status === "COMPLETED"
                            ? "Payment received."
                            : payment.status === "FAILED"
                              ? "The payment failed or was declined. You can send a new request."
                              : payment.provider_message || "Waiting for the customer to approve on their phone."}
                    </Notice>
                    <div className="flex items-center gap-2 text-sm text-muted">
                        Status <StatusBadge kind="payment" value={payment.status} />
                    </div>
                    <p className="text-xs text-muted">The request is idempotent: checking again never charges twice.</p>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    <FormGrid>
                        <SelectField label="Network" options={MOMO_METHODS} {...register("payment_method")} />
                        <TextField label="Phone" type="tel" required {...register("phone_number")} error={errors.phone_number} />
                        <TextField label={`Amount (${currency})`} type="number" min="1" required {...register("amount")} error={errors.amount} />
                        <TextField label="Customer email" type="email" required {...register("customer_email")} error={errors.customer_email} />
                    </FormGrid>
                </div>
            )}
        </Modal>
    );
}
