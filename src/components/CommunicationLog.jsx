import { useState } from "react";
import {
    ArrowDownLeftIcon,
    ArrowUpRightIcon,
    ChatCircleDotsIcon,
    EnvelopeSimpleIcon,
    NoteIcon,
    PhoneIcon,
    UserIcon,
    WhatsappLogoIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext.jsx";
import { useApiMutation, useCommunications } from "../hooks/queries.js";
import { logCommunication } from "../api/operations.js";
import { fmtDateTime } from "../lib/format.js";
import { Button } from "./ui/Button.jsx";
import { FormGrid, SelectField, TextField, TextareaField } from "./ui/Form.jsx";
import { EmptyState, QueryState } from "./ui/Feedback.jsx";

const CHANNELS = [
    ["CALL", "Phone call", PhoneIcon],
    ["SMS", "SMS", ChatCircleDotsIcon],
    ["WHATSAPP", "WhatsApp", WhatsappLogoIcon],
    ["EMAIL", "Email", EnvelopeSimpleIcon],
    ["IN_PERSON", "In person", UserIcon],
    ["NOTE", "Internal note", NoteIcon],
];
const ICON = Object.fromEntries(CHANNELS.map(([k, , I]) => [k, I]));
const NAME = Object.fromEntries(CHANNELS.map(([k, n]) => [k, n]));


export default function CommunicationLog({ customerId, bookingId, contractId }) {
    const { can } = useAuth();
    const filter = contractId ? { contract_id: contractId } : bookingId ? { booking_id: bookingId } : { customer_id: customerId };
    const log = useCommunications(filter);
    const blank = { channel: "CALL", direction: "OUTBOUND", subject: "", body: "" };
    const [form, setForm] = useState(blank);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const save = useApiMutation(
        () =>
            logCommunication({
                ...form,
                subject: form.subject || null,
                direction: form.channel === "NOTE" ? "INTERNAL" : form.direction,
                customer_id: customerId ?? null,
                booking_id: bookingId ?? null,
                contract_id: contractId ?? null,
            }),
        { success: "Added to the log", invalidate: ["communications"], onSuccess: () => setForm(blank) }
    );
    const canWrite = can("contract.update", "booking.update", "customer.update");

    return (
        <div className="flex flex-col gap-5 p-4">
            {canWrite && (
                <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
                    <FormGrid cols={3}>
                        <SelectField label="Channel" options={CHANNELS.map(([k, n]) => [k, n])} value={form.channel} onChange={set("channel")} />
                        {form.channel !== "NOTE" && (
                            <SelectField label="Direction" options={[["OUTBOUND", "We contacted them"], ["INBOUND", "They contacted us"]]} value={form.direction} onChange={set("direction")} />
                        )}
                        <TextField label="Subject" value={form.subject} onChange={set("subject")} placeholder="Optional" />
                    </FormGrid>
                    <TextareaField label="What was said" rows={2} value={form.body} onChange={set("body")} placeholder="Customer will return the car 2 hours late; agreed late fee." />
                    <div className="flex justify-end">
                        <Button variant="primary" size="sm" loading={save.isPending} disabled={!form.body.trim()} onClick={() => save.mutate()}>Add to log</Button>
                    </div>
                </div>
            )}
            <QueryState
                query={log}
                isEmpty={(d) => d.length === 0}
                empty={<EmptyState icon={ChatCircleDotsIcon} title="No contact logged yet" description="Calls, messages and notes appear here, newest first." />}
            >
                {(entries) => (
                    <ol className="flex flex-col gap-4">
                        {entries.map((e) => {
                            const Icon = ICON[e.channel] ?? NoteIcon;
                            const Dir = e.direction === "INBOUND" ? ArrowDownLeftIcon : ArrowUpRightIcon;
                            return (
                                <li key={e.id} className="flex gap-3">
                                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-sunken text-muted">
                                        <Icon className="size-4" aria-hidden />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-x-2 text-sm">
                                            <span className="font-medium text-ink">{NAME[e.channel]}</span>
                                            {e.direction !== "INTERNAL" && (
                                                <span className="inline-flex items-center gap-0.5 text-muted"><Dir className="size-3.5" aria-hidden />{e.direction === "INBOUND" ? "in" : "out"}</span>
                                            )}
                                            <span className="text-muted">· {fmtDateTime(e.occurred_at)}{e.author_name ? ` · ${e.author_name}` : ""}</span>
                                        </p>
                                        {e.subject && <p className="text-sm font-medium text-ink">{e.subject}</p>}
                                        <p className="whitespace-pre-line text-sm text-ink">{e.body}</p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </QueryState>
        </div>
    );
}
