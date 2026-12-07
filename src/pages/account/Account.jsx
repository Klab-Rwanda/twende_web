import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { CopyIcon, ShieldCheckIcon, SignOutIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation } from "../../hooks/queries.js";
import { changePassword, disable2fa, setup2fa, verify2fa } from "../../api/auth.js";
import { changePasswordSchema } from "../../validations/schemas.js";
import { Avatar, Badge, Card, CardHeader, DescriptionList, Mono, PageHeader } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextField } from "../../components/ui/Form.jsx";
import { ConfirmDialog } from "../../components/ui/Modal.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

export default function Account() {
    const { user, roles, tenant, session, branches, signOut, reload } = useAuth();
    const [setupInfo, setSetupInfo] = useState(null);
    const [code, setCode] = useState("");
    const [disablePwd, setDisablePwd] = useState("");
    const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);

    const copySecret = async () => {
        if (!setupInfo?.secret) return;
        try {
            await navigator.clipboard.writeText(setupInfo.secret);
            toast.success("Secret key copied");
        } catch {
            toast.error("Could not copy — copy the key manually.");
        }
    };
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({ resolver: zodResolver(changePasswordSchema) });
    const save = useApiMutation((d) => changePassword({ current_password: d.current_password, new_password: d.new_password }), {
        success: "Password changed. Other devices were signed out.",
        onSuccess: () => reset({ current_password: "", new_password: "", confirm: "" }),
    });
    const start2fa = useApiMutation(() => setup2fa(), {
        onSuccess: (res) => { setSetupInfo(res); setCode(""); },
    });
    const confirm2fa = useApiMutation(() => verify2fa({ code }), {
        success: "Two-factor authentication enabled.",
        onSuccess: async () => { setSetupInfo(null); setCode(""); await reload(); },
    });
    const turnOff2fa = useApiMutation(() => disable2fa({ password: disablePwd, code }), {
        success: "Two-factor authentication disabled.",
        onSuccess: async () => { setDisablePwd(""); setCode(""); await reload(); },
    });

    return (
        <div className="mx-auto max-w-3xl">
            <PageHeader overline="Account" title="My account" />
            <div className="flex flex-col gap-6">
                <Card tone="navy">
                    <div className="mb-6 flex items-center gap-4">
                        <Avatar name={user?.name} />
                        <div>
                            <p className="t-h3">{user?.name}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">{roles.map((r) => <Badge key={r.code} tone="navy">{r.name}</Badge>)}</div>
                        </div>
                    </div>
                    <DescriptionList
                        items={[
                            ["Company", tenant?.name],
                            ["Phone", user?.phone],
                            ["Email", user?.email],
                            ["Branches", session?.all_branches ? "All branches" : branches.map((b) => b.name).join(", ") || "None"],
                            ["Two-factor authentication", user?.two_factor_enabled ? "On" : "Off"],
                        ]}
                    />
                </Card>
                <Card>
                    <CardHeader
                        title="Two-factor authentication (2FA)"
                        description="Required for administrators, finance users and approvers."
                    />
                    {user?.two_factor_enabled ? (
                        <div className="flex flex-col gap-4">
                            <Notice tone="success" title="2FA is active on your account" />
                            <div className="grid gap-3 sm:grid-cols-2">
                                <TextField label="Current password" type="password" value={disablePwd} onChange={(e) => setDisablePwd(e.target.value)} />
                                <TextField label="6-digit code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
                            </div>
                            <div>
                                <Button variant="danger-outline" loading={turnOff2fa.isPending} disabled={!disablePwd || code.length < 6} onClick={() => turnOff2fa.mutate()}>
                                    Disable 2FA
                                </Button>
                            </div>
                        </div>
                    ) : setupInfo ? (
                        <div className="flex flex-col gap-4">
                            <Notice tone="info" title="Add this key to Google Authenticator or Authy">
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                    <span>Secret key: <Mono>{setupInfo.secret}</Mono></span>
                                    <Button size="sm" variant="outline" icon={CopyIcon} onClick={copySecret}>Copy key</Button>
                                </div>
                                {setupInfo.qr_code && (
                                    <img src={setupInfo.qr_code} alt="2FA QR code" className="mt-3 size-36 rounded-lg bg-white p-2" />
                                )}
                            </Notice>
                            <TextField label="Enter 6-digit code to confirm" inputMode="numeric" maxLength={6} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
                            <div className="flex gap-2">
                                <Button variant="ghost" onClick={() => setSetupInfo(null)}>Cancel</Button>
                                <Button variant="primary" icon={ShieldCheckIcon} loading={confirm2fa.isPending} disabled={code.length < 6} onClick={() => confirm2fa.mutate()}>
                                    Verify & enable 2FA
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <Button variant="secondary" icon={ShieldCheckIcon} loading={start2fa.isPending} onClick={() => start2fa.mutate()}>
                                Set up 2FA
                            </Button>
                        </div>
                    )}
                </Card>
                <Card>
                    <CardHeader title="Change password" description="You stay signed in here; every other device is signed out." />
                    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-col gap-4" noValidate>
                        <TextField label="Current password" type="password" autoComplete="current-password" {...register("current_password")} error={errors.current_password} />
                        <TextField label="New password" type="password" autoComplete="new-password" {...register("new_password")} error={errors.new_password} />
                        <TextField label="Confirm new password" type="password" autoComplete="new-password" {...register("confirm")} error={errors.confirm} />
                        <div>
                            <Button type="submit" variant="secondary" loading={save.isPending}>Change password</Button>
                        </div>
                    </form>
                </Card>
                <Card>
                    <CardHeader title="Devices" description="Lost a phone? Sign out everywhere." />
                    <Button variant="danger-outline" icon={SignOutIcon} onClick={() => setConfirmSignOutAll(true)}>Sign out of all devices</Button>
                </Card>
            </div>
            <ConfirmDialog
                open={confirmSignOutAll}
                onClose={() => setConfirmSignOutAll(false)}
                onConfirm={() => {
                    setConfirmSignOutAll(false);
                    signOut(true);
                }}
                danger
                title="Sign out of all devices?"
                confirmLabel="Sign out everywhere"
            >
                Every active session on phones, tablets and browsers — including this one — will be signed out immediately.
            </ConfirmDialog>
        </div>
    );
}
