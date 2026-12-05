import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { ScanIcon } from "@phosphor-icons/react";
import { createCustomer, updateCustomer } from "../../api/customers.js";
import { ocrScan } from "../../api/insight.js";
import { uploadFile } from "../../api/files.js";
import { useApiMutation } from "../../hooks/queries.js";
import { apiError } from "../../lib/http.js";
import { CUSTOMER_TYPE } from "../../lib/enums.js";
import { compact, customerEditSchema, customerSchema } from "../../validations/schemas.js";
import { Button } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, FormSection, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

const toPayload = (d) => {
    const rest = { ...d };
    delete rest.consent;
    return compact({
        ...rest,
        email: rest.email ?? null,
        licence_classes: rest.licence_classes ? rest.licence_classes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) : [],
    });
};


function ScanButton({ onResult }) {
    const [busy, setBusy] = useState(false);
    const [docType, setDocType] = useState("NATIONAL_ID");
    const run = async (file) => {
        setBusy(true);
        try {
            const image_url = await uploadFile(file);
            const result = await ocrScan({ image_url, document_type: docType });
            onResult(result, docType);
            toast.success("Scan read. Check every field before saving.");
        } catch (e) {
            toast.error(apiError(e, "The scan failed. Fill the form by hand."));
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-line-input bg-sunken p-3">
            <ScanIcon className="size-5 text-muted" aria-hidden />
            <p className="flex-1 text-sm text-muted">Photograph the ID, passport or licence to fill the form.</p>
            <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="h-9 rounded-lg border border-line-input bg-surface px-2 text-sm text-ink"
                aria-label="Document type"
            >
                <option value="NATIONAL_ID">National ID</option>
                <option value="PASSPORT">Passport</option>
                <option value="DRIVING_LICENCE">Driving licence</option>
            </select>
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3 text-sm font-semibold text-ink-inverse">
                {busy ? "Reading…" : "Scan"}
                <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    disabled={busy}
                    onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) run(f);
                    }}
                />
            </label>
        </div>
    );
}

export default function CustomerQuickForm({ customer, onCreated, onCancel }) {
    const editing = !!customer;
    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(editing ? customerEditSchema : customerSchema),
        defaultValues: customer
            ? {
                  ...customer,
                  email: customer.email ?? "",
                  trade_name: customer.trade_name ?? "",
                  tin_number: customer.tin_number ?? "",
                  national_id_or_passport: customer.national_id_or_passport ?? "",
                  driving_licence_number: customer.driving_licence_number ?? "",
                  licence_expiry_date: customer.licence_expiry_date ?? "",
                  licence_classes: (customer.licence_classes ?? []).join(", "),
                  date_of_birth: customer.date_of_birth ?? "",
                  marketing_consent: !!customer.marketing_consent,
              }
            : { customer_type: "INDIVIDUAL", credit_limit: 0, is_tax_exempt: false, consent: false, marketing_consent: false },
    });
    const type = useWatch({ control, name: "customer_type" });

    const save = useApiMutation(
        (d, tenantId) => (editing ? updateCustomer(tenantId, customer.id, toPayload(d)) : createCustomer(tenantId, toPayload(d))),
        {
            success: editing ? "Customer updated" : "Customer registered",
            invalidate: ["customers", "customer"],
            onSuccess: (c) => onCreated?.(c),
            errorToast: false,
        }
    );

    const applyScan = (r, docType) => {
        if (r.full_name) setValue("name", r.full_name, { shouldDirty: true });
        if (docType === "DRIVING_LICENCE") {
            if (r.document_number) setValue("driving_licence_number", r.document_number);
            if (r.expiry_date) setValue("licence_expiry_date", r.expiry_date.slice(0, 10));
        } else if (r.document_number) {
            setValue("national_id_or_passport", r.document_number);
        }
    };

    return (
        <form
            onSubmit={(e) => {


                e.stopPropagation();
                handleSubmit((d) => save.mutate(d))(e);
            }}
            className="flex flex-col gap-6"
            noValidate
        >
            {save.isError && <Notice tone="danger">{apiError(save.error)}</Notice>}
            {!editing && <ScanButton onResult={applyScan} />}

            <FormSection title="Who">
                <FormGrid>
                    <SelectField label="Customer type" options={CUSTOMER_TYPE} {...register("customer_type")} />
                    <TextField label="Full name" required {...register("name")} error={errors.name} />
                    {type !== "INDIVIDUAL" && (
                        <>
                            <TextField label="Company / trade name" {...register("trade_name")} error={errors.trade_name} />
                            <TextField label="TIN" {...register("tin_number")} error={errors.tin_number} />
                        </>
                    )}
                    <TextField label="Phone" type="tel" required {...register("phone")} error={errors.phone} hint="Used for MoMo requests" />
                    <TextField label="Email" type="email" {...register("email")} error={errors.email} />
                </FormGrid>
            </FormSection>

            <FormSection title="Identity and licence" description="ID and licence numbers are masked in lists.">
                <FormGrid>
                    <TextField label="National ID or passport no." {...register("national_id_or_passport")} error={errors.national_id_or_passport} />
                    <TextField label="Driving licence no." {...register("driving_licence_number")} error={errors.driving_licence_number} />
                    <TextField label="Licence expiry" type="date" {...register("licence_expiry_date")} error={errors.licence_expiry_date} />
                    <TextField label="Licence classes" placeholder="B, C, CE" {...register("licence_classes")} hint="Separate with commas" />
                    <TextField label="Date of birth" type="date" hint="Checked against the minimum driving age" {...register("date_of_birth")} />
                </FormGrid>
            </FormSection>

            {type !== "INDIVIDUAL" && (
                <FormSection title="Account terms">
                    <FormGrid>
                        <TextField label="Credit limit" type="number" min="0" {...register("credit_limit")} error={errors.credit_limit} />
                        <div className="flex items-end pb-2">
                            <Checkbox label="Tax exempt" {...register("is_tax_exempt")} />
                        </div>
                    </FormGrid>
                </FormSection>
            )}

            {!editing && (
                <div>
                    <Checkbox
                        label="The customer agrees to Twende processing their personal data"
                        description="ID, licence, photos and signatures, as required by Rwanda Law No. 058/2021 (CUS-08)."
                        {...register("consent")}
                    />
                    {errors.consent && <p className="mt-1 text-sm text-danger">{errors.consent.message}</p>}
                </div>
            )}
            <Checkbox
                label="Send offers and news"
                description="Marketing messages by SMS, WhatsApp or email. The date of consent is recorded and it can be withdrawn at any time."
                {...register("marketing_consent")}
            />

            <div className="flex justify-end gap-2 border-t border-line pt-4">
                {onCancel && (
                    <Button variant="ghost" onClick={onCancel}>
                        Cancel
                    </Button>
                )}
                <Button type="submit" variant="secondary" loading={save.isPending}>
                    {editing ? "Save changes" : "Register customer"}
                </Button>
            </div>
        </form>
    );
}
