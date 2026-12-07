import { useState } from "react";
import { CheckIcon, MagnifyingGlassIcon, ShieldWarningIcon, SpinnerGapIcon, UserPlusIcon } from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCustomers } from "../hooks/queries.js";
import { useDebounced } from "../hooks/useDebounced.js";
import { fmtDate, label as humanize } from "../lib/format.js";
import { Badge, StatusBadge } from "./ui/Display.jsx";
import { Button } from "./ui/Button.jsx";
import { Field, Input } from "./ui/Form.jsx";
import { Modal } from "./ui/Modal.jsx";
import CustomerQuickForm from "../pages/customers/CustomerQuickForm.jsx";

export default function CustomerPicker({ value, onChange, error, label, required, id, "aria-describedby": describedBy }) {
    const { can } = useAuth();
    const [q, setQ] = useState("");
    const [creating, setCreating] = useState(false);
    const term = useDebounced(q.trim(), 300);
    const results = useCustomers({ search: term }, { enabled: term.length >= 2 });
    const selected = value;

    const wrap = (content) =>
        label ? (
            <Field label={label} error={error} required={required} id={id}>
                {({ id: fieldId, describedBy: fieldDesc }) => content({ inputId: fieldId, inputDesc: fieldDesc })}
            </Field>
        ) : (
            <>
                {content({ inputId: id, inputDesc: describedBy })}
                {error && (
                    <p className="mt-1.5 text-[13px] text-danger" role="alert">
                        {error.message || String(error)}
                    </p>
                )}
            </>
        );

    if (selected) {
        const blocked = selected.risk_status === "BLACKLISTED";
        const expired = selected.licence_expiry_date && new Date(selected.licence_expiry_date) < new Date();
        return wrap(() => (
            <div className={`rounded-md border p-4 ${blocked ? "border-danger bg-danger-bg" : "border-line bg-sunken"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="font-semibold text-ink">{selected.name}</p>
                        <p className="text-sm text-muted tabular">
                            {selected.phone} · {humanize(selected.customer_type)}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                            Licence: {selected.driving_licence_number ? `valid to ${fmtDate(selected.licence_expiry_date)}` : "not recorded"}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <StatusBadge kind="risk" value={selected.risk_status} />
                        {expired && <Badge tone="danger">Licence expired</Badge>}
                        <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
                            Change
                        </Button>
                    </div>
                </div>
                {blocked && (
                    <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-danger">
                        <ShieldWarningIcon className="size-4" /> Blacklisted customers cannot make bookings.
                    </p>
                )}
                {selected.risk_status === "WATCH" && (
                    <p className="mt-2 text-sm text-warning">On watch: a manager must approve this rental.</p>
                )}
            </div>
        ));
    }

    return wrap(({ inputId, inputDesc }) => (
        <div className="flex flex-col gap-2">
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
                    <Input
                        id={inputId}
                        aria-describedby={inputDesc}
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                        placeholder="Name, phone or ID number"
                        aria-label={label ? undefined : "Search customers"}
                        className="pl-9"
                        error={error}
                    />
                </div>
                {can("customer.create") && (
                    <Button icon={UserPlusIcon} onClick={() => setCreating(true)}>
                        New
                    </Button>
                )}
            </div>
            {term.length >= 2 && (
                <ul className="max-h-64 overflow-y-auto rounded-md border border-line bg-surface">
                    {results.isLoading && (
                        <li className="flex items-center gap-2 px-4 py-3 text-sm text-muted">
                            <SpinnerGapIcon className="size-4 animate-spin" aria-hidden />
                            Searching…
                        </li>
                    )}
                    {results.data?.length === 0 && (
                        <li className="px-4 py-3 text-sm text-muted">No customer found. Register them with “New”.</li>
                    )}
                    {results.data?.map((c) => (
                        <li key={c.id}>
                            <button
                                type="button"
                                onClick={() => {
                                    onChange(c);
                                    setQ("");
                                }}
                                className="flex w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left last:border-0 hover:bg-sunken cursor-pointer"
                            >
                                <span className="flex-1">
                                    <span className="block text-sm font-semibold text-ink">{c.name}</span>
                                    <span className="block text-xs text-muted tabular">{c.phone}</span>
                                </span>
                                <StatusBadge kind="risk" value={c.risk_status} />
                                <CheckIcon className="size-4 text-transparent" aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Modal open={creating} onClose={() => setCreating(false)} title="Register customer" description="Scan the ID or licence to fill the form." size="lg">
                <CustomerQuickForm
                    onCreated={(c) => {
                        onChange(c);
                        setCreating(false);
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>
        </div>
    ));
}
