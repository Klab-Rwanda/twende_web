import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeftIcon, BuildingsIcon, CaretRightIcon } from "@phosphor-icons/react";
import { login, login2fa } from "../../api/auth.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiError } from "../../lib/http.js";
import { loginSchema } from "../../validations/schemas.js";
import { Button } from "../../components/ui/Button.jsx";
import { TextField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";
import AuthLayout, { AuthHeading } from "./AuthLayout.jsx";

const link = "font-medium text-ink underline decoration-line-input underline-offset-4 hover:decoration-ink";

export default function Login() {
    const { signIn } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [companies, setCompanies] = useState(null);
    const [credentials, setCredentials] = useState(null);
    const [challenge, setChallenge] = useState(null);
    const [totpCode, setTotpCode] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(loginSchema) });

    const mutation = useMutation({
        mutationFn: login,
        onSuccess: (res) => {
            if (res?.requires_2fa) {
                setChallenge(res.challenge_token);
                return;
            }
            signIn(res);
            navigate(location.state?.from?.pathname || "/", { replace: true });
        },
        onError: (error, vars) => {
            if (error.response?.status === 409 && error.response.data?.companies) {
                setCompanies(error.response.data.companies);
                setCredentials({ identifier: vars.identifier, password: vars.password });
            }
        },
    });

    const verify2fa = useMutation({
        mutationFn: login2fa,
        onSuccess: (tokens) => {
            signIn(tokens);
            navigate(location.state?.from?.pathname || "/", { replace: true });
        },
    });

    const serverError = mutation.isError && mutation.error.response?.status !== 409 ? apiError(mutation.error) : null;

    if (challenge) {
        return (
            <AuthLayout>
                <AuthHeading title="Two-factor code" />
                <p className="mb-4 text-sm text-muted">Enter the 6-digit code from your authenticator app.</p>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        verify2fa.mutate({ challenge_token: challenge, code: totpCode.trim() });
                    }}
                    noValidate
                >
                    {verify2fa.isError && <Notice tone="danger">{apiError(verify2fa.error)}</Notice>}
                    <TextField
                        label="Authenticator code"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="123456"
                        value={totpCode}
                        onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                        autoFocus
                    />
                    <Button type="submit" variant="primary" size="lg" loading={verify2fa.isPending} disabled={totpCode.length < 6}>
                        Verify & sign in
                    </Button>
                    <Button type="button" variant="ghost" icon={ArrowLeftIcon} onClick={() => { setChallenge(null); setTotpCode(""); }}>
                        Back to sign in
                    </Button>
                </form>
            </AuthLayout>
        );
    }

    if (companies) {
        return (
            <AuthLayout>
                <AuthHeading title="Choose company" />
                <ul className="flex flex-col gap-2">
                    {companies.map((c) => (
                        <li key={c.tenant_id}>
                            <button
                                type="button"
                                disabled={mutation.isPending}
                                onClick={() => mutation.mutate({ ...credentials, tenant_id: c.tenant_id })}
                                className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 text-left transition hover:border-line-input hover:shadow-sm cursor-pointer disabled:opacity-60"
                            >
                                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-sunken text-muted">
                                    <BuildingsIcon className="size-[18px]" aria-hidden />
                                </span>
                                <span className="flex-1 text-sm font-medium text-ink">{c.name}</span>
                                <CaretRightIcon className="size-4 text-muted transition group-hover:translate-x-0.5" aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
                {serverError && <Notice tone="danger" className="mt-4">{serverError}</Notice>}
                <Button variant="ghost" icon={ArrowLeftIcon} className="mt-6 -ml-3" onClick={() => setCompanies(null)}>
                    Use another account
                </Button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            aside={
                <>
                    New company?
                    <br />
                    <Link to="/register-company" className={link}>
                        Apply
                    </Link>
                </>
            }
        >
            <AuthHeading title="Sign in" />

            <form className="flex flex-col gap-4" onSubmit={handleSubmit((d) => mutation.mutate(d))} noValidate>
                {serverError && <Notice tone="danger">{serverError}</Notice>}
                <TextField
                    label="Email or phone"
                    autoComplete="username"
                    autoFocus
                    placeholder="you@company.rw"
                    className="[&_input]:h-11"
                    {...register("identifier")}
                    error={errors.identifier}
                />
                <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="[&_input]:h-11"
                    {...register("password")}
                    error={errors.password}
                />
                <Button type="submit" variant="primary" size="lg" loading={mutation.isPending} className="mt-2 w-full">
                    Sign in
                </Button>
            </form>

            <p className="mt-6 text-center text-[13px] text-muted">
                Have an invitation code?{" "}
                <Link to="/activate" className={link}>
                    Activate
                </Link>
            </p>
            <p className="mt-2 text-center text-xs text-muted">
                Forgot your password? Ask your company administrator to reset it in Settings.
            </p>
        </AuthLayout>
    );
}
