import { Navigate, useLocation } from "react-router-dom";
import { LockIcon } from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext.jsx";
import { Wordmark } from "./ui/Display.jsx";
import { ButtonLink } from "./ui/Button.jsx";
import MobileOnly from "../pages/auth/MobileOnly.jsx";

export function Splash() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy">
            <Wordmark inverse className="text-4xl" />
            <div className="h-1 w-24 overflow-hidden rounded-full bg-road">
                <div className="h-full w-1/3 animate-pulse rounded-full bg-amber" />
            </div>
        </div>
    );
}


export function RequireAuth({ children }) {
    const { status, isMobileOnly } = useAuth();
    const location = useLocation();
    if (status === "loading") return <Splash />;
    if (status !== "authenticated") return <Navigate to="/login" replace state={{ from: location }} />;
    if (isMobileOnly) return <MobileOnly />;
    return children;
}

export function PublicOnly({ children }) {
    const { status } = useAuth();
    if (status === "loading") return <Splash />;
    if (status === "authenticated") return <Navigate to="/" replace />;
    return children;
}

export function Forbidden() {
    return (
        <div className="flex flex-col items-center py-20 text-center">
            <span className="mb-4 inline-flex size-14 items-center justify-center rounded-full bg-sunken text-muted">
                <LockIcon className="size-7" aria-hidden />
            </span>
            <h1 className="t-h2">This page isn't part of your role</h1>
            <p className="mt-2 max-w-md text-muted">
                Your company administrator decides what each role can see. Ask them if you need access.
            </p>
            <ButtonLink to="/" className="mt-6">
                Back to dashboard
            </ButtonLink>
        </div>
    );
}

/** Page-level permission gate (any one of `perms`). */
export function RequirePerm({ perms, children }) {
    const { can } = useAuth();
    return can(...perms) ? children : <Forbidden />;
}
