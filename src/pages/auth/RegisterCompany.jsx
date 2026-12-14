import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CheckCircleIcon } from "@phosphor-icons/react";
import { registerCompany } from "../../api/auth.js";
import { apiError } from "../../lib/http.js";
import { compact, companySchema } from "../../validations/schemas.js";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import AuthLayout, { AuthHeading, AuthSteps } from "./AuthLayout.jsx";

const HEADLINE = "Apply for Twende";
const link = "font-medium text-ink underline decoration-line-input underline-offset-4 hover:decoration-ink";

export default function RegisterCompany() {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(companySchema),
        defaultValues: { country: "Rwanda", currency: "RWF" },
    });
    const mutation = useMutation({ mutationFn: (d) => registerCompany(compact(d)) });

    if (mutation.isSuccess) {
        return (
            <AuthLayout headline={HEADLINE} lead="We will review it shortly.">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-success-bg text-success">
                    <CheckCircleIcon className="size-7" weight="duotone" aria-hidden />
                </span>
                <div className="mt-5">
                    <AuthHeading title="Application sent">
                        <span className="font-medium text-ink">{mutation.data.company_name}</span> is under review. You will
                        get an invitation code once approved.
                    </AuthHeading>
                </div>
                <ButtonLink to="/activate" variant="primary" size="lg" className="w-full">
                    I have an invitation code
                </ButtonLink>
                <ButtonLink to="/login" variant="ghost" className="mt-2 w-full">
                    Back to sign in
                </ButtonLink>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            headline={HEADLINE}
            lead="Approved companies get an owner invitation."
            aside={
                <>
                    Have an account?
                    <br />
                    <Link to="/login" className={link}>
                        Sign in
                    </Link>
                </>
            }
        >
            
            <AuthSteps current={1} />
            <AuthHeading title="Your company" />

            <form className="flex flex-col gap-4" onSubmit={handleSubmit((d) => mutation.mutate(d))} noValidate>
                {mutation.isError && <Notice tone="danger">{apiError(mutation.error)}</Notice>}
                <TextField label="Company name" required placeholder="e.g. Kigali Car Hire Ltd" {...register("company_name")} error={errors.company_name} />
                <FormGrid>
                    <TextField label="Contact person" required {...register("contact_name")} error={errors.contact_name} />
                    <TextField label="Phone" type="tel" required placeholder="+250 7…" {...register("contact_phone")} error={errors.contact_phone} />
                </FormGrid>
                <TextField label="Email" type="email" required hint="Your owner invitation code is emailed here once you are approved." {...register("contact_email")} error={errors.contact_email} />
                <TextField label="TIN (RRA)" inputMode="numeric" maxLength={9} placeholder="123456789" hint="9-digit RRA TIN (needed for EBM invoices)" {...register("tin_number")} error={errors.tin_number} />
                <FormGrid>
                    <SelectField label="Country" options={["Rwanda", "Uganda", "Kenya", "Tanzania", "Burundi", "DR Congo"].map((c) => [c, c])} {...register("country")} />
                    <SelectField label="Currency" options={["RWF", "UGX", "KES", "TZS", "BIF", "USD"].map((c) => [c, c])} {...register("currency")} />
                </FormGrid>
                <Button type="submit" variant="primary" size="lg" loading={mutation.isPending} className="mt-2 w-full">
                    Send application
                </Button>
            </form>
        </AuthLayout>
    );
}
