import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { registerOwner } from "../../api/auth.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiError } from "../../lib/http.js";
import { compact, ownerSchema } from "../../validations/schemas.js";
import { Button } from "../../components/ui/Button.jsx";
import { FormGrid, TextField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import AuthLayout, { AuthHeading, AuthSteps } from "./AuthLayout.jsx";

const link = "font-medium text-ink underline decoration-line-input underline-offset-4 hover:decoration-ink";

export default function ActivateOwner() {
    const [params] = useSearchParams();
    const { signIn } = useAuth();
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(ownerSchema),
        defaultValues: { invitation_token: params.get("token") ?? "" },
    });

    const mutation = useMutation({
        mutationFn: (d) =>
            registerOwner(
                compact({ invitation_token: d.invitation_token, name: d.name, phone: d.phone, email: d.email, password: d.password })
            ),
        onSuccess: (tokens) => {
            signIn(tokens);
            navigate("/settings", { replace: true });
        },
    });

    return (
        <AuthLayout
            headline="Set up your company"
            lead="Then add branches, vehicles and staff."
            aside={
                <Link to="/login" className={link}>
                    Back to sign in
                </Link>
            }
        >
            <AuthSteps current={2} />
            <AuthHeading title="Owner account" />

            <form className="flex flex-col gap-4" onSubmit={handleSubmit((d) => mutation.mutate(d))} noValidate>
                {mutation.isError && <Notice tone="danger">{apiError(mutation.error)}</Notice>}
                <TextField
                    label="Invitation code"
                    className="[&_input]:font-mono [&_input]:tracking-wide"
                    required
                    {...register("invitation_token")}
                    error={errors.invitation_token}
                />
                <TextField label="Full name" required autoComplete="name" {...register("name")} error={errors.name} />
                <FormGrid>
                    <TextField label="Phone" type="tel" required autoComplete="tel" {...register("phone")} error={errors.phone} />
                    <TextField label="Email" type="email" autoComplete="email" {...register("email")} error={errors.email} />
                </FormGrid>
                <FormGrid>
                    <TextField label="Password" type="password" required autoComplete="new-password" {...register("password")} error={errors.password} />
                    <TextField label="Confirm password" type="password" required autoComplete="new-password" {...register("confirm")} error={errors.confirm} />
                </FormGrid>
                <Button type="submit" variant="primary" size="lg" loading={mutation.isPending} className="mt-2 w-full">
                    Create account
                </Button>
            </form>
        </AuthLayout>
    );
}
