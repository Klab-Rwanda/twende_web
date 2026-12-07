import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { CopyIcon, PaperPlaneTiltIcon, SparkleIcon } from "@phosphor-icons/react";
import { askFleet, smartMessage } from "../../api/insight.js";
import { apiError } from "../../lib/http.js";
import { label } from "../../lib/format.js";
import { Card, PageHeader, Tabs } from "../../components/ui/Display.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { Notice } from "../../components/ui/Feedback.jsx";

const SUGGESTIONS = [
    "Which vehicles cost more than they earn?",
    "Which truck made the least money this month?",
    "Who owes me?",
    "Which vehicles were idle most of the month?",
];

function ResultTable({ rows }) {
    if (!rows?.length) return null;
    const cols = Object.keys(rows[0]);
    return (
        <div className="mt-3 overflow-x-auto rounded-lg border border-line scroll-thin">
            <table className="w-full text-sm">
                <thead className="bg-sunken">
                    <tr>{cols.map((c) => <th key={c} className="px-3 py-2 text-left text-xs font-normal text-muted">{label(c)}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={i} className="border-t border-line">
                            {cols.map((c) => (
                                <td key={c} className={`px-3 py-2 text-ink ${typeof r[c] === "number" ? "text-right tabular" : ""}`}>
                                    {typeof r[c] === "number" ? r[c].toLocaleString() : String(r[c] ?? "—")}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Chat() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const endRef = useRef(null);
    const ask = useMutation({
        mutationFn: askFleet,
        onSuccess: (res) => setMessages((m) => [...m, { role: "assistant", text: res.answer, table: res.data_table }]),
        onError: (e) => setMessages((m) => [...m, { role: "error", text: apiError(e, "The assistant is unavailable. Every report still works from the menu.") }]),
    });
    useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, ask.isPending]);

    const send = (text) => {
        const q = text.trim();
        if (!q || ask.isPending) return;
        setMessages((m) => [...m, { role: "user", text: q }]);
        setInput("");
        ask.mutate(q);
    };

    return (
        <div className="flex min-h-[60vh] flex-col">
            <div className="flex-1 space-y-4 p-4 md:p-6">
                {messages.length === 0 && (
                    <div className="py-8 text-center">
                        <span className="inline-flex size-12 items-center justify-center rounded-full bg-blue-tint text-blue"><SparkleIcon className="size-6" /></span>
                        <p className="t-h3 mt-3">Ask in plain language</p>
                        <p className="mx-auto mt-1 max-w-md text-sm text-muted">Answers come only from your company's data. The assistant suggests; you decide.</p>
                        <div className="mt-5 flex flex-wrap justify-center gap-2">
                            {SUGGESTIONS.map((s) => (
                                <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink hover:bg-sunken cursor-pointer">
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {messages.map((m, i) =>
                    m.role === "user" ? (
                        <div key={i} className="flex justify-end">
                            <p className="max-w-[80%] rounded-lg rounded-br-sm bg-ink px-4 py-2.5 text-sm text-ink-inverse">{m.text}</p>
                        </div>
                    ) : m.role === "error" ? (
                        <Notice key={i} tone="danger">{m.text}</Notice>
                    ) : (
                        <div key={i} className="max-w-[90%]">
                            <div className="rounded-lg rounded-bl-sm border border-line bg-sunken px-4 py-3">
                                <p className="text-sm whitespace-pre-wrap text-ink">{m.text}</p>
                                <ResultTable rows={m.table} />
                            </div>
                        </div>
                    )
                )}
                {ask.isPending && <p className="text-sm text-muted">Looking through your data…</p>}
                <div ref={endRef} />
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    send(input);
                }}
                className="flex gap-2 border-t border-line p-3 md:p-4"
            >
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Which vehicles cost more than they earn?"
                    aria-label="Ask your fleet"
                    className="h-12 flex-1 rounded-lg border border-line-input bg-surface px-4 text-sm text-ink outline-none focus:border-focus"
                />
                <Button type="submit" variant="primary" size="lg" icon={PaperPlaneTiltIcon} loading={ask.isPending} disabled={!input.trim()}>
                    Ask
                </Button>
            </form>
        </div>
    );
}

function SmartMessage() {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        defaultValues: { event_type: "payment_reminder", language: "en", recipient_name: "", details: "" },
    });
    const draft = useMutation({
        mutationFn: (d) => smartMessage({ event_type: d.event_type, language: d.language, recipient_name: d.recipient_name, details: { notes: d.details } }),
    });
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(`${draft.data.subject}\n\n${draft.data.body}`);
            toast.success("Copied. Paste it into WhatsApp, SMS or email.");
        } catch {
            toast.error("Could not copy — copy the text manually.");
        }
    };
    return (
        <div className="grid gap-6 p-4 md:p-6 lg:grid-cols-2">
            <form onSubmit={handleSubmit((d) => draft.mutate(d))} className="flex flex-col gap-4" noValidate>
                <FormGrid>
                    <SelectField
                        label="Message"
                        options={[
                            ["booking_confirmation", "Booking confirmation"],
                            ["return_reminder", "Return reminder"],
                            ["payment_reminder", "Payment reminder"],
                            ["overdue_notice", "Overdue rental"],
                        ]}
                        {...register("event_type")}
                    />
                    <SelectField label="Language" options={[["en", "English"], ["rw", "Kinyarwanda"], ["fr", "French"]]} {...register("language")} />
                </FormGrid>
                <TextField label="Customer name" required {...register("recipient_name", { required: "Enter the customer name" })} error={errors.recipient_name} />
                <TextareaField label="Details" rows={4} placeholder="RAD 214 B due back today 17:00, balance RWF 45,000" {...register("details")} />
                <div>
                    <Button type="submit" variant="secondary" icon={SparkleIcon} loading={draft.isPending}>Draft message</Button>
                </div>
            </form>
            <div>
                {draft.isError && <Notice tone="danger">{apiError(draft.error)}</Notice>}
                {draft.data ? (
                    <Card className="bg-sunken shadow-none">
                        <p className="text-xs font-normal text-muted">{draft.data.channel} · {draft.data.language}</p>
                        <p className="mt-2 font-semibold text-ink">{draft.data.subject}</p>
                        <p className="mt-2 text-sm whitespace-pre-wrap text-ink">{draft.data.body}</p>
                        <Button size="sm" className="mt-4" icon={CopyIcon} onClick={copy}>Copy</Button>
                    </Card>
                ) : (
                    <p className="text-sm text-muted">Drafts appear here for you to review before sending.</p>
                )}
            </div>
        </div>
    );
}

export default function AskFleet() {
    const [tab, setTab] = useState("ask");
    return (
        <>
            <PageHeader overline="Money and insight" title="Ask your fleet" description="Plain-language questions about revenue, debts and vehicles, plus message drafts for customers." />
            <Card padded={false}>
                <Tabs className="px-2" value={tab} onChange={setTab} tabs={[["ask", "Ask"], ["message", "Smart messages"]]} />
                {tab === "ask" ? <Chat /> : <SmartMessage />}
            </Card>
        </>
    );
}
