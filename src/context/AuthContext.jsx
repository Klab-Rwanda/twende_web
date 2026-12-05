import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { me, logout as apiLogout } from "../api/auth.js";
import { onSessionEnd, tokens } from "../lib/http.js";


const WEB_WORKSPACES = ["platform", "management", "rental_operations", "rental_workspace", "fleet", "finance"];

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const queryClient = useQueryClient();
    const [session, setSession] = useState(null);
    const [status, setStatus] = useState(tokens.refresh ? "loading" : "anonymous");


    useEffect(() => {
        if (!tokens.refresh) return;
        let cancelled = false;
        me()
            .then((data) => {
                if (cancelled) return;
                setSession(data);
                setStatus("authenticated");
            })
            .catch(() => {
                if (cancelled) return;
                tokens.clear();
                setStatus("anonymous");
            });
        return () => {
            cancelled = true;
        };
    }, []);


    useEffect(
        () =>
            onSessionEnd(() => {
                setSession(null);
                setStatus("anonymous");
                queryClient.clear();
            }),
        [queryClient]
    );

    const signIn = useCallback((authTokens) => {
        tokens.save(authTokens);
        setSession(authTokens.session);
        setStatus("authenticated");
    }, []);

    const signOut = useCallback(
        async (allDevices = false) => {
            const refresh = tokens.refresh;
            try {
                if (refresh) await apiLogout(refresh, allDevices);
            } catch {

            }
            tokens.clear();
            queryClient.clear();
            setSession(null);
            setStatus("anonymous");
        },
        [queryClient]
    );

    const reload = useCallback(async () => {
        const data = await me();
        setSession(data);
        return data;
    }, []);

    const value = useMemo(() => {
        const permissions = new Set(session?.permissions ?? []);
        const isPlatformAdmin = !!session?.is_platform_admin;
        const can = (...keys) => isPlatformAdmin || keys.some((k) => permissions.has(k));
        const workspaces = session?.workspaces ?? [];
        const webWorkspaces = workspaces.filter((w) => WEB_WORKSPACES.includes(w.key));
        return {
            session,
            status,
            user: session?.user ?? null,
            tenant: session?.tenant ?? null,
            tenantId: session?.tenant?.id ?? null,
            currency: session?.tenant?.currency ?? "RWF",
            roles: session?.roles ?? [],
            branches: session?.branches ?? [],
            isPlatformAdmin,
            webWorkspaces,
            isMobileOnly: !!session && webWorkspaces.length === 0,
            can,
            signIn,
            signOut,
            reload,
        };
    }, [session, status, signIn, signOut, reload]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}
