import { useState } from "react";
import { CheckIcon, ShieldCheckIcon, XIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useLookup, usePendingApprovals, useUsers } from "../../hooks/queries.js";
import { decideApproval } from "../../api/operations.js";
import { fmtDateTime, label } from "../../lib/format.js";
import { Badge, Card, PageHeader, SummaryStrip } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextareaField } from "../../components/ui/Form.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { EmptyState, QueryState } from "../../components/ui/Feedback.jsx";

function DecideModal({ approval, decision, onClose }) {
    const [comment, setComment] = useState("");
    const approve = decision === "APPROVED";
    const save = useApiMutation(() => decideApproval(approval.id, { decision, comment: comment || undefined }), {
        success: approve ? "Approved" : "Rejected",
        invalidate: ["approvals", "deposits", "bookings", "contracts", "dashboard"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open
            onClose={onClose}
            size="sm"
            title={approve ? "Approve request" : "Reject request"}
            description="Your decision, time and comment are recorded in the audit trail."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant={approve ? "primary" : "danger"} loading={save.isPending} onClick={() => save.mutate()}>
                        {approve ? "Approve" : "Reject"}
                    </Button>
                </>
            }
        >
            <p className="mb-4 text-sm text-ink">{approval.reason}</p>
            <TextareaField label="Comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={approve ? "Optional" : "Tell the requester why"} />
        </Modal>
    );
}

export default function Approvals() {
    const { can } = useAuth();
    const [deciding, setDeciding] = useState(null);
    const approvals = usePendingApprovals();
    const users = useUsers({ enabled: can("user.view") });
    const userById = useLookup(users.data);

    return (
        <>
            <PageHeader
                overline="Money and insight"
                title="Approvals"
                description="Discounts, refunds, damage charges, overrides and credit rentals waiting for a decision (SRS 9.1)."
            />
            <SummaryStrip
                loading={approvals.isLoading}
                items={[
                    ["Waiting for a decision", (approvals.data ?? []).length],
                    ["Kinds of request", new Set((approvals.data ?? []).map((a) => a.target_type)).size],
                    [
                        "Oldest request",
                        (approvals.data ?? []).length
                            ? fmtDateTime((approvals.data ?? []).map((a) => a.requested_at).sort()[0])
                            : "—",
                    ],
                ]}
            />
            <QueryState
                query={approvals}
                empty={<Card><EmptyState icon={ShieldCheckIcon} title="Nothing waiting" description="New requests appear here and in your alerts." /></Card>}
            >
                {(list) => (
                    <ul className="flex flex-col gap-3">
                        {list.map((a) => (
                            <li key={a.id}>
                                <Card className="flex flex-wrap items-center gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge tone="warning">{label(a.target_type)}</Badge>
                                            <span className="text-sm text-muted">
                                                {userById.get(a.requested_by_id)?.name ?? "Staff"} · {fmtDateTime(a.requested_at)}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-sm text-ink">{a.reason}</p>
                                    </div>
                                    {can("approval.decide") && (
                                        <div className="flex gap-2">
                                            <Button variant="danger-outline" icon={XIcon} onClick={() => setDeciding({ approval: a, decision: "REJECTED" })}>Reject</Button>
                                            <Button variant="secondary" icon={CheckIcon} onClick={() => setDeciding({ approval: a, decision: "APPROVED" })}>Approve</Button>
                                        </div>
                                    )}
                                </Card>
                            </li>
                        ))}
                    </ul>
                )}
            </QueryState>
            {deciding && <DecideModal {...deciding} onClose={() => setDeciding(null)} />}
        </>
    );
}
