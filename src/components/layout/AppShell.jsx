import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    AddressBookIcon,
    BellIcon,
    CarProfileIcon,
    CaretDownIcon,
    CaretRightIcon,
    CheckIcon,
    ChecksIcon,
    ListIcon,
    MagnifyingGlassIcon,
    MapPinIcon,
    MoonIcon,
    SignOutIcon,
    SunIcon,
    UserCircleIcon,
    XIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { navForUser } from "../../lib/nav.js";
import { useAlerts, useCustomers, useVehicles } from "../../hooks/queries.js";
import { useDebounced } from "../../hooks/useDebounced.js";
import { alertConfig, alertKey, timeFrom } from "../../lib/alerts.js";
import { Avatar, Plate, StatusBadge, Wordmark } from "../ui/Display.jsx";
import { IconButton } from "../ui/Button.jsx";

function NavItem({ item, onNavigate, isDefaultSettings = false }) {
    const { pathname, search } = useLocation();
    const hasQuery = item.to.includes("?");
    return (
        <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => {
                const active = hasQuery
                    ? `${pathname}${search}` === item.to || (isDefaultSettings && pathname === "/settings" && !search)
                    : isActive;
                return `relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                    active ? "bg-white/10 font-medium text-ink" : "text-muted hover:bg-white/5 hover:text-ink"
                }`;
            }}
        >
            {({ isActive }) => {
                const active = hasQuery
                    ? `${pathname}${search}` === item.to || (isDefaultSettings && pathname === "/settings" && !search)
                    : isActive;
                return (
                    <>
                        <item.icon
                            className={`size-[17px] shrink-0 ${active ? "text-amber" : ""}`}
                            weight={active ? "fill" : "regular"}
                            aria-hidden
                        />
                        <span className="truncate">{item.label}</span>
                        {active && <span className="ml-auto size-1.5 rounded-full bg-amber" aria-hidden />}
                    </>
                );
            }}
        </NavLink>
    );
}

function Sidebar({ onNavigate, headerAction }) {
    const { can, isPlatformAdmin, roles, tenant, signOut, webWorkspaces } = useAuth();
    const groups = navForUser({
        isPlatformAdmin,
        roleCodes: roles.map((r) => r.code),
        workspaceKeys: webWorkspaces.map((w) => w.key),
        can,
    });
    const firstSettingsTo = groups.flatMap((g) => g.items).find((i) => i.to.startsWith("/settings?tab="))?.to;

    return (
        <nav className="surface-navy flex h-full flex-col dark:border-r dark:border-line dark:bg-[var(--brand-navy)]" aria-label="Main">
            <div className="flex h-16 shrink-0 items-center justify-between gap-2.5 px-6">
                <Link to="/" onClick={onNavigate} aria-label="Twende home">
                    <Wordmark />
                </Link>
                {headerAction}
            </div>
            <div className="mx-4 mb-2 flex items-center gap-3 rounded-xl bg-sunken px-3 py-2.5">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber text-[13px] font-medium text-on-amber">
                    {(tenant?.name || "T").trim()[0].toUpperCase()}
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-ink">{tenant?.name}</span>
                    <span className="block text-xs text-muted">
                        {isPlatformAdmin ? "Twende platform" : webWorkspaces.map((w) => w.label).join(" · ") || "Rental company"}
                    </span>
                </span>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4 scroll-thin">
                {groups.map((group) => (
                    <div key={group.section} className="mt-5">
                        <p className="px-3 pb-1.5 text-xs text-muted/80">{group.section}</p>
                        <ul className="flex flex-col gap-0.5">
                            {group.items.map((item) => (
                                <li key={item.to}>
                                    <NavItem item={item} onNavigate={onNavigate} isDefaultSettings={item.to === firstSettingsTo} />
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="border-t border-line px-4 py-3">
                <button
                    type="button"
                    onClick={() => signOut()}
                    className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-white/5 hover:text-danger cursor-pointer"
                >
                    <SignOutIcon className="size-[17px]" aria-hidden />
                    Sign out
                </button>
            </div>
        </nav>
    );
}

function GlobalSearch() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [q, setQ] = useState("");
    const [open, setOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [activeIdx, setActiveIdx] = useState(0);
    const boxRef = useRef(null);
    const inputRef = useRef(null);
    const listboxId = useId();

    const debounced = useDebounced(q.trim(), 250);
    const activeSearch = open && debounced.length >= 2;
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") && activeSearch });
    const customers = useCustomers({ search: debounced }, { enabled: can("customer.view") && activeSearch });

    useEffect(() => {
        const close = (e) => {
            if (!boxRef.current?.contains(e.target)) {
                setOpen(false);
            }
        };
        const onGlobalKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setMobileOpen(true);
                setOpen(true);
                requestAnimationFrame(() => inputRef.current?.focus());
            }
        };
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", onGlobalKey);
        return () => {
            document.removeEventListener("mousedown", close);
            document.removeEventListener("keydown", onGlobalKey);
        };
    }, []);

    const hits = useMemo(() => {
        if (debounced.length < 2) return [];
        const norm = (s) => (s || "").toLowerCase().replace(/\s+/g, "");
        const vHits = (vehicles.data ?? [])
            .filter((v) => norm(v.plate_number).includes(norm(debounced)) || norm(`${v.make}${v.model}`).includes(norm(debounced)))
            .slice(0, 5)
            .map((v) => ({ kind: "vehicle", id: `v-${v.id}`, to: `/fleet/${v.id}`, data: v }));
        const cHits = (customers.data ?? []).slice(0, 5).map((c) => ({
            kind: "customer",
            id: `c-${c.id}`,
            to: `/customers/${c.id}`,
            data: c,
        }));
        return [...vHits, ...cHits];
    }, [debounced, vehicles.data, customers.data]);

    const clampedIdx = hits.length > 0 ? Math.min(activeIdx, hits.length - 1) : -1;

    const go = useCallback(
        (path) => {
            setOpen(false);
            setMobileOpen(false);
            setQ("");
            navigate(path);
        },
        [navigate]
    );

    const onKeyDown = (e) => {
        if (e.key === "Escape") {
            setOpen(false);
            setMobileOpen(false);
            inputRef.current?.blur();
            return;
        }
        if (!open || hits.length === 0) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx((i) => (i + 1) % hits.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx((i) => (i - 1 + hits.length) % hits.length);
        } else if (e.key === "Enter" && clampedIdx >= 0 && hits[clampedIdx]) {
            e.preventDefault();
            go(hits[clampedIdx].to);
        }
    };

    if (!can("vehicle.view", "customer.view")) return <div className="flex-1" />;

    return (
        <div ref={boxRef} className="relative flex-1 sm:max-w-md">
            <IconButton
                label="Search plate, customer or phone"
                icon={MagnifyingGlassIcon}
                onClick={() => {
                    setMobileOpen((v) => !v);
                    setOpen(true);
                    requestAnimationFrame(() => inputRef.current?.focus());
                }}
                className="border border-line bg-surface sm:hidden"
            />
            <div
                className={
                    mobileOpen
                        ? "fixed inset-x-3 top-2 z-50 sm:static sm:inset-auto sm:block"
                        : "hidden sm:block"
                }
            >
                <div className="relative">
                    <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden />
                    <input
                        ref={inputRef}
                        type="search"
                        role="combobox"
                        aria-expanded={open && debounced.length >= 2}
                        aria-controls={listboxId}
                        aria-autocomplete="list"
                        aria-activedescendant={clampedIdx >= 0 ? `${listboxId}-${hits[clampedIdx].id}` : undefined}
                        value={q}
                        onChange={(e) => {
                            setQ(e.target.value);
                            setActiveIdx(0);
                            setOpen(true);
                        }}
                        onFocus={() => setOpen(true)}
                        onKeyDown={onKeyDown}
                        placeholder="Search plate, customer or phone (Ctrl+K)"
                        aria-label="Search plate, customer or phone"
                        className="h-10 w-full rounded-full border border-line bg-surface pr-9 pl-10 text-[13px] text-ink placeholder:text-muted/80 shadow-sm outline-none transition focus:border-focus focus:ring-4 focus:ring-focus/10 sm:pr-4 sm:shadow-none"
                    />
                    {mobileOpen && (
                        <button
                            type="button"
                            onClick={() => {
                                setMobileOpen(false);
                                setOpen(false);
                            }}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink sm:hidden"
                            aria-label="Close search"
                        >
                            <XIcon className="size-4" />
                        </button>
                    )}
                </div>
                {open && debounced.length >= 2 && (
                    <div
                        id={listboxId}
                        role="listbox"
                        className="absolute top-12 right-0 left-0 z-40 max-h-96 overflow-y-auto rounded-2xl border border-line bg-raised p-2 shadow-lg"
                    >
                        {hits.length === 0 && (
                            <p className="px-3 py-4 text-sm text-muted">
                                {vehicles.isFetching || customers.isFetching ? "Searching…" : `No vehicle or customer matches “${debounced}”.`}
                            </p>
                        )}
                        {hits.map((hit, idx) => {
                            const selected = idx === clampedIdx;
                            if (hit.kind === "vehicle") {
                                const v = hit.data;
                                return (
                                    <button
                                        key={hit.id}
                                        id={`${listboxId}-${hit.id}`}
                                        role="option"
                                        aria-selected={selected}
                                        type="button"
                                        onClick={() => go(hit.to)}
                                        className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left cursor-pointer ${
                                            selected ? "bg-sunken" : "hover:bg-sunken"
                                        }`}
                                    >
                                        <CarProfileIcon className="size-4 text-muted" aria-hidden />
                                        <Plate>{v.plate_number}</Plate>
                                        <span className="flex-1 truncate text-sm text-ink">
                                            {v.make} {v.model}
                                        </span>
                                        <StatusBadge kind="vehicle" value={v.status} />
                                    </button>
                                );
                            }
                            const c = hit.data;
                            return (
                                <button
                                    key={hit.id}
                                    id={`${listboxId}-${hit.id}`}
                                    role="option"
                                    aria-selected={selected}
                                    type="button"
                                    onClick={() => go(hit.to)}
                                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left cursor-pointer ${
                                        selected ? "bg-sunken" : "hover:bg-sunken"
                                    }`}
                                >
                                    <AddressBookIcon className="size-4 text-muted" aria-hidden />
                                    <span className="flex-1 truncate text-sm font-medium text-ink">{c.name}</span>
                                    <span className="text-sm text-muted tabular">{c.phone}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

const SEEN_LIMIT = 300;
const TONE = {
    HIGH: { icon: "bg-danger-bg text-danger", dot: "bg-danger" },
    MEDIUM: { icon: "bg-amber-tint text-amber-text", dot: "bg-amber" },
    LOW: { icon: "bg-sunken text-muted", dot: "bg-link" },
};

function useSeenAlerts(tenantId) {
    const storageKey = `twende.alerts.seen.${tenantId ?? "none"}`;
    const [seen, setSeen] = useState(() => {
        try {
            return new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
        } catch {
            return new Set();
        }
    });
    const save = (next) => {
        setSeen(next);
        try {
            localStorage.setItem(storageKey, JSON.stringify([...next].slice(-SEEN_LIMIT)));
        } catch {
            // Ignore localStorage unavailability
        }
    };
    return {
        seen,
        markRead: (keys) => save(new Set([...seen, ...keys])),
    };
}

function AlertRow({ alert, unread, onOpen }) {
    const cfg = alertConfig(alert);
    const tone = TONE[alert.severity] ?? TONE.LOW;
    const Icon = cfg.icon;
    return (
        <li>
            <button
                type="button"
                onClick={() => onOpen(alert)}
                className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none cursor-pointer"
            >
                <span className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl ${tone.icon}`}>
                    <Icon className="size-[18px]" weight="duotone" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                        <span className={`truncate text-sm ${unread ? "font-semibold text-ink" : "font-medium text-ink/80"}`}>
                            {alert.title}
                        </span>
                        {unread && <span className={`size-1.5 shrink-0 rounded-full ${tone.dot}`} aria-label="Unread" />}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted">{alert.message}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                        {alert.occurred_at && <span>{timeFrom(alert.occurred_at)}</span>}
                        <span className="ml-auto inline-flex items-center gap-1 font-medium text-ink opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
                            {cfg.action}
                            <CaretRightIcon className="size-3" aria-hidden />
                        </span>
                    </span>
                </span>
            </button>
        </li>
    );
}

function AlertsMenu() {
    const { can, tenantId } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState("all");
    const ref = useRef(null);
    const alerts = useAlerts({ enabled: can("alert.view") });
    const { seen, markRead } = useSeenAlerts(tenantId);

    useEffect(() => {
        if (!open) return undefined;
        const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("mousedown", close);
            document.removeEventListener("keydown", esc);
        };
    }, [open]);

    if (!can("alert.view")) return null;

    const all = (alerts.data ?? []).filter((a) => {
        const cfg = alertConfig(a);
        return !cfg.perm || can(cfg.perm);
    });
    const unread = all.filter((a) => !seen.has(alertKey(a)));
    const urgentUnread = unread.some((a) => a.severity === "HIGH");
    const list = filter === "unread" ? unread : filter === "urgent" ? all.filter((a) => a.severity === "HIGH") : all;

    const openAlert = (a) => {
        markRead([alertKey(a)]);
        setOpen(false);
        const to = alertConfig(a).to(a);
        if (to) navigate(to);
    };

    return (
        <div ref={ref} className="relative">
            <IconButton
                label={unread.length ? `Notifications, ${unread.length} unread` : "Notifications"}
                icon={BellIcon}
                onClick={() => setOpen((o) => !o)}
                className="border border-line bg-surface"
                aria-expanded={open}
            />
            {unread.length > 0 && (
                <span
                    className={`pointer-events-none absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium leading-4 ring-2 ring-surface ${
                        urgentUnread ? "bg-danger text-white dark:text-navy" : "bg-amber text-on-amber"
                    }`}
                >
                    {unread.length > 99 ? "99+" : unread.length}
                </span>
            )}
            {open && (
                <div className="absolute top-12 right-0 z-40 flex max-h-[min(36rem,calc(100vh-6rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-lg">
                    <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
                        <p className="text-[15px] font-semibold text-ink">Notifications</p>
                        {unread.length > 0 && (
                            <button
                                type="button"
                                onClick={() => markRead(all.map(alertKey))}
                                className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline cursor-pointer"
                            >
                                <ChecksIcon className="size-3.5" aria-hidden />
                                Mark all read
                            </button>
                        )}
                    </div>
                    <div className="flex gap-1.5 px-4 pb-3" role="tablist" aria-label="Filter notifications">
                        {[
                            ["all", "All", all.length],
                            ["unread", "Unread", unread.length],
                            ["urgent", "Urgent", all.filter((a) => a.severity === "HIGH").length],
                        ].map(([key, text, n]) => (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={filter === key}
                                onClick={() => setFilter(key)}
                                className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs transition-colors cursor-pointer ${
                                    filter === key ? "bg-navy text-white dark:bg-amber dark:text-on-amber" : "bg-sunken text-muted hover:text-ink"
                                }`}
                            >
                                {text}
                                <span className="tabular opacity-70">{n}</span>
                            </button>
                        ))}
                    </div>
                    <ul className="flex-1 divide-y divide-line overflow-y-auto border-t border-line scroll-thin">
                        {alerts.isLoading && <li className="px-4 py-6 text-center text-sm text-muted">Loading…</li>}
                        {alerts.isError && (
                            <li className="px-4 py-6 text-center text-sm text-danger">
                                Could not load notifications.{" "}
                                <button type="button" className="font-medium underline cursor-pointer" onClick={() => alerts.refetch()}>
                                    Try again
                                </button>
                            </li>
                        )}
                        {!alerts.isLoading && !alerts.isError && list.length === 0 && (
                            <li className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                                <span className="inline-flex size-10 items-center justify-center rounded-full bg-success-bg text-success">
                                    <CheckIcon className="size-5" aria-hidden />
                                </span>
                                <span className="text-sm font-medium text-ink">You're all caught up</span>
                                <span className="text-xs text-muted">
                                    {filter === "all" ? "Nothing needs your attention." : "Nothing here right now."}
                                </span>
                            </li>
                        )}
                        {list.map((a) => (
                            <AlertRow key={alertKey(a)} alert={a} unread={!seen.has(alertKey(a))} onOpen={openAlert} />
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

/** After navigating to /page#section, scroll the section into view once it renders, and flash it. */
function useHashScroll() {
    const { pathname, hash } = useLocation();
    useEffect(() => {
        if (!hash) return undefined;
        let tries = 0;
        const timer = setInterval(() => {
            const el = document.getElementById(decodeURIComponent(hash.slice(1)));
            if (el || ++tries > 40) {
                clearInterval(timer);
                if (!el) return;
                el.scrollIntoView({ behavior: "smooth", block: "start" });
                el.classList.add("ring-2", "ring-amber", "rounded-2xl");
                setTimeout(() => el.classList.remove("ring-2", "ring-amber", "rounded-2xl"), 1800);
            }
        }, 100);
        return () => clearInterval(timer);
    }, [pathname, hash]);
}

function UserMenu() {
    const { user, roles, signOut } = useAuth();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!open) return undefined;
        const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("mousedown", close);
            document.removeEventListener("keydown", esc);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="ml-1 flex items-center gap-2.5 rounded-full p-1 pr-3 transition-colors hover:bg-surface cursor-pointer"
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Account menu"
            >
                <Avatar name={user?.name} size="sm" />
                <span className="hidden text-left lg:block">
                    <span className="block max-w-40 truncate text-[13px] font-medium leading-5 text-ink">{user?.name}</span>
                    <span className="block max-w-40 truncate text-xs leading-4 text-muted">{roles.map((r) => r.name).join(", ")}</span>
                </span>
                <CaretDownIcon className="hidden size-4 text-muted lg:block" aria-hidden />
            </button>
            {open && (
                <div role="menu" className="absolute top-12 right-0 z-40 w-56 rounded-2xl border border-line bg-raised p-1.5 shadow-lg">
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setOpen(false);
                            navigate("/account");
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-ink hover:bg-sunken cursor-pointer"
                    >
                        <UserCircleIcon className="size-4" /> My account
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => signOut()}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-danger hover:bg-danger-bg cursor-pointer"
                    >
                        <SignOutIcon className="size-4" /> Sign out
                    </button>
                </div>
            )}
        </div>
    );
}

function BranchScope() {
    const { session, branches, isPlatformAdmin } = useAuth();
    if (isPlatformAdmin) return null;
    const text = session?.all_branches
        ? "All branches"
        : branches.length === 0
          ? "No branch assigned"
          : branches.map((b) => b.name).join(", ");
    return (
        <span className="mr-1 hidden h-10 max-w-44 items-center gap-1.5 truncate rounded-full border border-line bg-surface px-3.5 text-[13px] text-muted md:flex xl:max-w-52" title="Branches you can see">
            <MapPinIcon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{text}</span>
        </span>
    );
}

export default function AppShell() {
    useHashScroll();
    const [drawer, setDrawer] = useState(false);
    const drawerRef = useRef(null);
    const { theme, toggle } = useTheme();

    useEffect(() => {
        if (!drawer) return undefined;
        const previous = document.activeElement;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const first = drawerRef.current?.querySelector(focusableSelector);
        (first || drawerRef.current)?.focus();

        const onKey = (e) => {
            if (e.key === "Escape") {
                setDrawer(false);
                return;
            }
            if (e.key !== "Tab" || !drawerRef.current) return;
            const list = Array.from(drawerRef.current.querySelectorAll(focusableSelector));
            if (list.length === 0) return;
            const head = list[0];
            const tail = list[list.length - 1];
            if (e.shiftKey && document.activeElement === head) {
                e.preventDefault();
                tail.focus();
            } else if (!e.shiftKey && document.activeElement === tail) {
                e.preventDefault();
                head.focus();
            }
        };

        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
            previous?.focus?.();
        };
    }, [drawer]);

    return (
        <div className="min-h-screen bg-bg">
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-surface focus:p-2">
                Skip to content
            </a>
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block print:hidden">
                <Sidebar />
            </aside>
            {drawer && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={() => setDrawer(false)} aria-hidden />
                    <aside
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Navigation menu"
                        tabIndex={-1}
                        className="surface-navy absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-lg outline-none"
                    >
                        <Sidebar
                            onNavigate={() => setDrawer(false)}
                            headerAction={
                                <button
                                    type="button"
                                    onClick={() => setDrawer(false)}
                                    className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-white/10 hover:text-ink cursor-pointer"
                                    aria-label="Close menu"
                                >
                                    <XIcon className="size-5" />
                                </button>
                            }
                        />
                    </aside>
                </div>
            )}
            <div className="lg:pl-64 print:pl-0">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-2 bg-bg/85 px-4 backdrop-blur-md md:gap-4 md:px-8 print:hidden">
                    <IconButton label="Open menu" icon={ListIcon} onClick={() => setDrawer(true)} className="lg:hidden" />
                    <GlobalSearch />
                    <div className="ml-auto flex items-center gap-2">
                        <BranchScope />
                        <IconButton
                            label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                            icon={theme === "dark" ? SunIcon : MoonIcon}
                            onClick={toggle}
                            className="border border-line bg-surface"
                        />
                        <AlertsMenu />
                        <UserMenu />
                    </div>
                </header>
                <main id="main" className="mx-auto w-full max-w-[1400px] px-4 pt-4 pb-10 md:px-8 md:pt-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
