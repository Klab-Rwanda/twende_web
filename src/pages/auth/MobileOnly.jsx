import { DeviceMobileIcon, SignOutIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Wordmark } from "../../components/ui/Display.jsx";


export default function MobileOnly() {
    const { user, roles, signOut } = useAuth();
    const roleNames = roles.map((r) => r.name).join(" and ") || "your role";
    return (
        <div className="flex min-h-screen flex-col bg-bg px-4 py-6">
            <header className="mx-auto w-full max-w-md">
                <Wordmark />
            </header>
            <main className="flex flex-1 items-center justify-center">
                <div className="surface-navy w-full max-w-md rounded-3xl p-8 text-center shadow-md">
                    <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-white/[0.08] text-amber">
                        <DeviceMobileIcon className="size-7" weight="duotone" aria-hidden />
                    </span>
                    <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink">Use the Twende mobile app</h1>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                        Hi {user?.name?.split(" ")[0]}. Accounts for {roleNames} work on the phone app, where you see your
                        assigned jobs, bookings, contracts and payments.
                    </p>
                    <Button variant="inverse" icon={SignOutIcon} className="mt-8" onClick={() => signOut()}>
                        Sign out
                    </Button>
                </div>
            </main>
        </div>
    );
}
