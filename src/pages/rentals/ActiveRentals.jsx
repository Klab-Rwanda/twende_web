import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useActiveRentals, useContracts, useCustomers, useLookup, useVehicles } from "../../hooks/queries.js";
import { fmtDateTime, isSameDay, relativeDays } from "../../lib/format.js";
import { isOutOnRent } from "../../lib/status.js";
import { Badge, Card, Money, Mono, PageHeader, Plate, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Field, Input } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

const lineTotal = (c) => (c.lines ?? []).reduce((s, l) => s + Number(l.total_amount || 0), 0);

export default function ActiveRentals({ returnsOnly = false }) {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [tab, setTab] = useState(returnsOnly ? "returns" : "active");
    const [q, setQ] = useState("");
    const active = useActiveRentals();
    const drafts = useContracts({ contract_status: "DRAFT" });
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const customerById = useLookup(customers.data);
    const vehicleById = useLookup(vehicles.data);

    const now = new Date();
    const overdue = (c) => new Date(c.expected_return_datetime) < now;
    const activeList = active.data ?? [];
    const returns = activeList
        .filter((c) => overdue(c) || isSameDay(c.expected_return_datetime, now))
        .sort((a, b) => new Date(a.expected_return_datetime) - new Date(b.expected_return_datetime));
    const lists = { active: activeList, handover: drafts.data ?? [], returns };
    const query = tab === "handover" ? drafts : active;
    const term = q.trim().toLowerCase().replace(/\s/g, "");
    const rows = lists[tab].filter(
        (c) =>
            !term ||
            c.contract_number.toLowerCase().includes(term) ||
            vehicleById.get(c.vehicle_id)?.plate_number.toLowerCase().replace(/\s/g, "").includes(term) ||
            customerById.get(c.customer_id)?.name.toLowerCase().replace(/\s/g, "").includes(term)
    );

    return (
        <>
            <PageHeader
                overline="Operate"
                title={returnsOnly ? "Returns due" : "Active rentals"}
                description="Open a rental from its plate number to receive the vehicle back."
            />
            <SummaryStrip
                loading={active.isLoading}
                items={[
                    ["Out on rent", activeList.length],
                    ["Overdue", activeList.filter(overdue).length],
                    ["Due back today", activeList.filter((c) => !overdue(c) && isSameDay(c.expected_return_datetime, now)).length],
                    ["Awaiting handover", (drafts.data ?? []).length],
                ]}
            />
            <Card padded={false}>
                <Tabs
                    className="px-2"
                    value={tab}
                    onChange={setTab}
                    tabs={[
                        ["active", "Out on rent", activeList.length],
                        ["returns", "Due today and overdue", returns.length],
                        ["handover", "Waiting for handover", lists.handover.length],
                    ]}
                />
                <Toolbar>
                    <Field label="Find a rental" className="w-full sm:w-80">
                        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Plate, contract or customer" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={query}
                    rows={rows}
                    onRowClick={(c) => navigate(`/rentals/${c.id}`)}
                    empty={<EmptyState icon={KeyIcon} title={tab === "handover" ? "No contracts waiting for handover" : "No rentals here"} />}
                    columns={[
                        {
                            key: "veh",
                            header: "Vehicle",
                            cell: (c) => {
                                const v = vehicleById.get(c.vehicle_id);
                                return v ? (
                                    <span className="flex items-center gap-2">
                                        <Plate>{v.plate_number}</Plate>
                                        <span className="hidden text-muted xl:inline">{v.make} {v.model}</span>
                                    </span>
                                ) : "—";
                            },
                        },
                        { key: "no", header: "Contract", cell: (c) => <Mono>{c.contract_number}</Mono> },
                        { key: "cust", header: "Customer", cell: (c) => customerById.get(c.customer_id)?.name ?? "—" },
                        { key: "start", header: "Started", cell: (c) => fmtDateTime(c.start_datetime), hideOnMobile: true },
                        {
                            key: "ret",
                            header: "Expected return",
                            cell: (c) => (
                                <span className="flex flex-col">
                                    <span>{fmtDateTime(c.expected_return_datetime)}</span>
                                    {isOutOnRent(c) && <span className={`text-xs ${overdue(c) ? "text-danger" : "text-muted"}`}>{relativeDays(c.expected_return_datetime)}</span>}
                                </span>
                            ),
                        },
                        { key: "chg", header: "Charges", align: "right", cell: (c) => <Money value={lineTotal(c)} />, hideOnMobile: true },
                        {
                            key: "status",
                            header: "Status",
                            cell: (c) => (isOutOnRent(c) && overdue(c) ? <Badge tone="danger">Overdue</Badge> : <StatusBadge kind="contract" value={c.status} />),
                        },
                    ]}
                />
            </Card>
        </>
    );
}
