import { useState } from "react";
import { Link } from "react-router-dom";
import { CopyIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useDuplicateCandidates } from "../../hooks/queries.js";
import { mergeCustomer } from "../../api/customers.js";
import { fmtDate } from "../../lib/format.js";
import { Badge } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/Modal.jsx";
import { EmptyState, QueryState } from "../../components/ui/Feedback.jsx";


export default function DuplicateCustomers() {
    const { tenantId } = useAuth();
    const groups = useDuplicateCandidates();
    const [merge, setMerge] = useState(null);
    const run = useApiMutation(() => mergeCustomer(tenantId, merge.keep.id, merge.drop.id), {
        success: "Customers merged",
        invalidate: ["customer-duplicates", "customers", "customer", "bookings"],
        onSuccess: () => setMerge(null),
    });
    return (
        <div className="p-4">
            <QueryState
                query={groups}
                empty={<EmptyState icon={CopyIcon} title="No duplicates found" description="No two customers share a phone, email, ID or licence number." />}
            >
                {(list) => (
                    <ul className="flex flex-col gap-4">
                        {list.map((g) => (
                            <li key={g.customers.map((c) => c.id).join()} className="rounded-xl border border-line p-4">
                                <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                                    Same {g.matched_on.map((m) => <Badge key={m} tone="warning">{m}</Badge>)}
                                </p>
                                <ul className="flex flex-col gap-2">
                                    {g.customers.map((c, i) => (
                                        <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                            <Link to={`/customers/${c.id}`} className="font-medium text-ink hover:underline">{c.name}</Link>
                                            <span className="tabular text-muted">{c.phone}</span>
                                            {c.email && <span className="text-muted">{c.email}</span>}
                                            <span className="text-muted">since {fmtDate(c.created_at)}</span>
                                            {i > 0 && (
                                                <Button size="sm" className="ml-auto" onClick={() => setMerge({ keep: g.customers[0], drop: c })}>
                                                    Merge into {g.customers[0].name}
                                                </Button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                )}
            </QueryState>
            <ConfirmDialog
                open={!!merge}
                onClose={() => setMerge(null)}
                onConfirm={() => run.mutate()}
                loading={run.isPending}
                danger
                title="Merge these customers?"
                confirmLabel="Merge"
            >
                All bookings, rentals, invoices, payments and deposits of <strong>{merge?.drop.name}</strong> move to{" "}
                <strong>{merge?.keep.name}</strong> (the older record). Missing details are filled in and the stricter risk status is kept. This cannot be undone.
            </ConfirmDialog>
        </div>
    );
}
