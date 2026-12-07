import { useState } from "react";
import { CalendarDotsIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useLookup, usePriceRules } from "../../hooks/queries.js";
import { createPriceRule, deletePriceRule, updatePriceRule } from "../../api/rates.js";
import { fmtDate } from "../../lib/format.js";
import { Badge } from "../../components/ui/Display.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Checkbox, FormGrid, SelectField, TextField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState, Notice } from "../../components/ui/Feedback.jsx";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPES = [["WEEKEND", "Days of the week"], ["SEASON", "Season (date range)"], ["HOLIDAY", "Public holiday"]];

function RuleModal({ rule, categories, onClose }) {
    const [err, setErr] = useState(null);
    const [form, setForm] = useState(() => ({
        name: rule?.name ?? "",
        rule_type: rule?.rule_type ?? "WEEKEND",
        category_id: rule?.category_id ?? "",
        weekdays: rule?.weekdays ?? [5, 6],
        start_date: rule?.start_date ?? "",
        end_date: rule?.end_date ?? "",
        percent_change: rule?.percent_change ?? 15,
        is_active: rule?.is_active ?? true,
    }));
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
    const toggleDay = (d) =>
        setForm((f) => ({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d].sort() }));
    const save = useApiMutation(
        () => {
            const body = {
                ...form,
                category_id: form.category_id || null,
                percent_change: Number(form.percent_change),
                weekdays: form.rule_type === "WEEKEND" ? form.weekdays : [],
                start_date: form.rule_type === "WEEKEND" ? null : form.start_date || null,
                end_date: form.rule_type === "WEEKEND" ? null : (form.rule_type === "HOLIDAY" ? form.end_date || form.start_date : form.end_date) || null,
            };
            return rule ? updatePriceRule(rule.id, body) : createPriceRule(body);
        },
        { success: "Price rule saved", invalidate: ["price-rules"], onSuccess: onClose }
    );
    const submit = () => {
        if (!form.name.trim()) return setErr("Enter a rule name.");
        const pctVal = Number(form.percent_change);
        if (Number.isNaN(pctVal) || pctVal < -90 || pctVal > 300) return setErr("Price change must be between -90% and 300%.");
        if (form.rule_type === "WEEKEND") {
            if (!form.weekdays.length) return setErr("Select at least one day of the week.");
        } else {
            if (!form.start_date) return setErr(form.rule_type === "HOLIDAY" ? "Pick the holiday date." : "Pick the start date.");
            if (form.rule_type === "SEASON" && !form.end_date) return setErr("Pick the end date.");
            if (form.end_date && form.end_date < form.start_date) return setErr("End date cannot be before start date.");
        }
        setErr(null);
        save.mutate();
    };
    return (
        <Modal
            open
            onClose={onClose}
            title={rule ? "Edit price rule" : "New price rule"}
            description="Raises or lowers the daily price on the days it covers. A holiday beats a season, which beats a day-of-week rule."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={submit}>Save</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {err && <Notice tone="warning">{err}</Notice>}
                <FormGrid>
                    <TextField label="Name" required value={form.name} onChange={set("name")} placeholder="Weekend surcharge" />
                    <SelectField label="Applies on" options={TYPES} value={form.rule_type} onChange={set("rule_type")} />
                    <SelectField label="Vehicle type" placeholder="All vehicle types" options={categories.map((c) => [c.id, c.name])} value={form.category_id} onChange={set("category_id")} />
                    <TextField label="Price change (%)" type="number" min="-90" max="300" hint="20 = 20% more, -10 = 10% off" value={form.percent_change} onChange={set("percent_change")} />
                </FormGrid>
                {form.rule_type === "WEEKEND" ? (
                    <div>
                        <p className="mb-2 text-sm font-medium text-ink">Days</p>
                        <div className="flex flex-wrap gap-2">
                            {DAYS.map((d, i) => (
                                <button
                                    key={d}
                                    type="button"
                                    aria-pressed={form.weekdays.includes(i)}
                                    onClick={() => toggleDay(i)}
                                    className={`rounded-full border px-3 py-1 text-sm cursor-pointer ${form.weekdays.includes(i) ? "border-ink bg-ink text-ink-inverse" : "border-line text-muted hover:text-ink"}`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <FormGrid>
                        <TextField label={form.rule_type === "HOLIDAY" ? "Date" : "From"} type="date" required value={form.start_date} onChange={set("start_date")} />
                        <TextField label={form.rule_type === "HOLIDAY" ? "Until (optional)" : "To"} type="date" value={form.end_date} onChange={set("end_date")} />
                    </FormGrid>
                )}
                <Checkbox label="Active" checked={form.is_active} onChange={set("is_active")} />
            </div>
        </Modal>
    );
}


export default function PriceRules({ categories }) {
    const { can } = useAuth();
    const rules = usePriceRules();
    const categoryById = useLookup(categories);
    const [modal, setModal] = useState(null);
    const [removing, setRemoving] = useState(null);
    const remove = useApiMutation(() => deletePriceRule(removing.id), {
        success: "Price rule removed",
        invalidate: ["price-rules"],
        onSuccess: () => setRemoving(null),
    });
    const canManage = can("rate.manage");
    const when = (r) =>
        r.rule_type === "WEEKEND"
            ? r.weekdays.map((d) => DAYS[d]).join(", ")
            : r.start_date === r.end_date
              ? fmtDate(r.start_date)
              : `${fmtDate(r.start_date)} – ${fmtDate(r.end_date)}`;

    return (
        <>
            <Toolbar>
                <Notice tone="info" className="mr-auto">Quotes and new bookings include these rules; existing bookings keep their agreed price.</Notice>
                {canManage && <Button icon={PlusIcon} onClick={() => setModal({ rule: null })}>New rule</Button>}
            </Toolbar>
            <DataTable
                query={rules}
                empty={<EmptyState icon={CalendarDotsIcon} title="No price rules" description="Add a weekend surcharge, a high-season rate or holiday pricing." />}
                columns={[
                    { key: "n", header: "Rule", cell: (r) => <span className="font-semibold">{r.name}</span> },
                    { key: "t", header: "Type", cell: (r) => TYPES.find(([k]) => k === r.rule_type)?.[1] },
                    { key: "w", header: "When", cell: when },
                    { key: "c", header: "Vehicle type", cell: (r) => (r.category_id ? categoryById.get(r.category_id)?.name ?? "—" : "All"), hideOnMobile: true },
                    { key: "p", header: "Change", align: "right", cell: (r) => <Badge tone={r.percent_change >= 0 ? "warning" : "green"}>{r.percent_change > 0 ? "+" : ""}{Number(r.percent_change)}%</Badge> },
                    { key: "a", header: "Status", cell: (r) => (r.is_active ? <Badge tone="green">Active</Badge> : <Badge>Off</Badge>), hideOnMobile: true },
                    {
                        key: "e",
                        header: "",
                        align: "right",
                        cell: (r) =>
                            canManage && (
                                <span className="inline-flex gap-1">
                                    <IconButton label="Edit rule" icon={PencilSimpleIcon} onClick={() => setModal({ rule: r })} />
                                    <IconButton label="Remove rule" icon={TrashIcon} onClick={() => setRemoving(r)} />
                                </span>
                            ),
                    },
                ]}
            />
            {modal && <RuleModal rule={modal.rule} categories={categories} onClose={() => setModal(null)} />}
            <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate()} loading={remove.isPending} danger title="Remove this price rule?" confirmLabel="Remove">
                {removing?.name} will no longer change quotes.
            </ConfirmDialog>
        </>
    );
}
