import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useContracts } from "../../hooks/queries.js";
import { createInvoice } from "../../api/finance.js";
import { money, toDateInput, addDays } from "../../lib/format.js";
import { apiError } from "../../lib/http.js";
import { CONTRACT_LINE_TYPE, INVOICE_TYPE } from "../../lib/enums.js";
import { compact, invoiceSchema } from "../../validations/schemas.js";
import { Card, PageHeader } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Field, FormGrid, FormSection, Input, Select, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import CustomerPicker from "../../components/CustomerPicker.jsx";

export default function NewInvoice() {
    const navigate = useNavigate();
    const { currency } = useAuth();
    const [customer, setCustomer] = useState(null);
    const contracts = useContracts({ customer_id: customer?.id }, { enabled: !!customer });
    const {
        register,
        handleSubmit,
        control,
        setValue,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(invoiceSchema),
        defaultValues: {
            customer_id: "",
            contract_id: "",
            invoice_type: "INVOICE",
            issue_date: toDateInput(new Date()),
            due_date: toDateInput(addDays(new Date(), 30)),
            notes: "",
            lines: [{ line_type: "EXTRA", description: "", quantity: 1, unit_price: 0, tax_rate: 18 }],
        },
    });
    const lines = useFieldArray({ control, name: "lines" });
    const w = useWatch({ control });
    const subtotal = (w.lines ?? []).reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0), 0);
    const tax = (w.lines ?? []).reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0) * ((Number(l.tax_rate) || 0) / 100), 0);

    const save = useApiMutation((d) => createInvoice(d), {
        success: (i) => `${i.invoice_number} issued`,
        invalidate: ["invoices", "statement", "customer"],
        onSuccess: (i) => navigate(`/finance/invoices/${i.id}`),
        errorToast: false,
    });
    const submit = (d) =>
        save.mutate(
            compact({
                ...d,
                contract_id: d.contract_id || undefined,
                lines: d.lines.map((l) => ({ ...l, tax_rate: l.tax_rate / 100 })),
            })
        );

    return (
        <form onSubmit={handleSubmit(submit)} noValidate className="mx-auto max-w-4xl">
            <PageHeader backTo="/finance/invoices" backLabel="Invoices" overline="Invoices" title="New invoice" description="Use a credit note to reverse an issued invoice." />
            <div className="flex flex-col gap-6">
                {save.isError && <Notice tone="danger" title="Not issued">{apiError(save.error)}</Notice>}
                <Card>
                    <FormSection title="Customer">
                        <CustomerPicker
                            value={customer}
                            error={errors.customer_id}
                            onChange={(c) => {
                                setCustomer(c);
                                setValue("customer_id", c?.id ?? "", { shouldValidate: !!c });
                            }}
                        />
                        <FormGrid>
                            <SelectField label="Type" options={INVOICE_TYPE} {...register("invoice_type")} />
                            <SelectField label="Rental" placeholder="Not linked" options={(contracts.data ?? []).map((c) => [c.id, c.contract_number])} {...register("contract_id")} />
                            <TextField label="Issue date" type="date" {...register("issue_date")} />
                            <TextField label="Due date" type="date" {...register("due_date")} />
                        </FormGrid>
                    </FormSection>
                </Card>
                <Card>
                    <FormSection title="Lines">
                        {errors.lines?.root && <p className="text-sm text-danger">{errors.lines.root.message}</p>}
                        {lines.fields.map((f, i) => (
                            <div key={f.id} className="grid grid-cols-2 items-end gap-2 border-b border-line pb-3 last:border-0 sm:grid-cols-[150px_minmax(0,1fr)_70px_120px_70px_auto]">
                                <Field label="Type"><Select options={CONTRACT_LINE_TYPE} {...register(`lines.${i}.line_type`)} /></Field>
                                <Field label="Description"><Input {...register(`lines.${i}.description`)} error={errors.lines?.[i]?.description} /></Field>
                                <Field label="Qty"><Input type="number" min="0" step="any" {...register(`lines.${i}.quantity`)} /></Field>
                                <Field label={`Price (${currency})`}><Input type="number" min="0" {...register(`lines.${i}.unit_price`)} /></Field>
                                <Field label="VAT %"><Input type="number" min="0" max="100" {...register(`lines.${i}.tax_rate`)} /></Field>
                                <Button size="icon" variant="ghost" aria-label="Remove line" icon={TrashIcon} onClick={() => lines.remove(i)} disabled={lines.fields.length === 1} />
                            </div>
                        ))}
                        <div>
                            <Button size="sm" variant="ghost" icon={PlusIcon} onClick={() => lines.append({ line_type: "EXTRA", description: "", quantity: 1, unit_price: 0, tax_rate: 18 })}>Add line</Button>
                        </div>
                        <dl className="surface-navy ml-auto flex w-full max-w-xs flex-col gap-1.5 rounded-2xl p-5 text-sm shadow-md">
                            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{money(subtotal, currency)}</dd></div>
                            <div className="flex justify-between"><dt className="text-muted">VAT</dt><dd className="tabular">{money(tax, currency)}</dd></div>
                            <div className="flex justify-between border-t border-line pt-2"><dt className="font-semibold">Total</dt><dd className="t-amount">{money(subtotal + tax, currency)}</dd></div>
                        </dl>
                        <TextareaField label="Notes" rows={2} {...register("notes")} />
                    </FormSection>
                </Card>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => navigate("/finance/invoices")}>Cancel</Button>
                    <Button type="submit" variant="primary" size="lg" loading={save.isPending}>Issue invoice</Button>
                </div>
            </div>
        </form>
    );
}
