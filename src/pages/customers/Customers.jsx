import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AddressBookIcon, UserPlusIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCustomers } from "../../hooks/queries.js";
import { useDebounced } from "../../hooks/useDebounced.js";
import { fmtDate, label, mask } from "../../lib/format.js";
import { RISK_STATUS } from "../../lib/enums.js";
import { Card, Money, PageHeader, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { Field, Input } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";
import DuplicateCustomers from "./DuplicateCustomers.jsx";

export default function Customers() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [risk, setRisk] = useState("ALL");
    const [q, setQ] = useState("");
    const search = useDebounced(q.trim(), 300);
    const allCustomers = useCustomers();
    const customers = useCustomers(
        { search: search || undefined, risk_status: risk === "ALL" || risk === "DUPLICATES" ? undefined : risk }
    );
    const summaryData = allCustomers.data ?? customers.data ?? [];

    return (
        <>
            <PageHeader
                overline="Manage"
                title="Customers"
                description="Individuals, companies, government and NGO accounts."
                actions={can("customer.create") && <ButtonLink to="/customers/new" variant="primary" icon={UserPlusIcon}>Register customer</ButtonLink>}
            />
            <SummaryStrip
                loading={allCustomers.isLoading && customers.isLoading}
                items={[
                    ["Customers", summaryData.length],
                    ["With balance due", summaryData.filter((c) => Number(c.outstanding_balance) > 0).length],
                    ["Total outstanding", <Money key="o" value={summaryData.reduce((s, c) => s + Number(c.outstanding_balance || 0), 0)} />],
                    ["Blacklisted", summaryData.filter((c) => c.risk_status === "BLACKLISTED").length],
                ]}
            />
            <Card padded={false}>
                <Tabs className="px-2" value={risk} onChange={setRisk} tabs={[["ALL", "All"], ...RISK_STATUS.map((r) => [r, label(r)]), ...(can("customer.update") ? [["DUPLICATES", "Possible duplicates"]] : [])]} />
                {risk === "DUPLICATES" ? <DuplicateCustomers /> : (<>
                <Toolbar>
                    <Field label="Search" className="w-full sm:w-80">
                        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, email or ID" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={customers}
                    onRowClick={(c) => navigate(`/customers/${c.id}`)}
                    empty={<EmptyState icon={AddressBookIcon} title={search ? "No customer matches" : "No customers yet"} />}
                    columns={[
                        { key: "name", header: "Name", cell: (c) => <span className="font-semibold">{c.name}</span> },
                        { key: "type", header: "Type", cell: (c) => label(c.customer_type), hideOnMobile: true },
                        { key: "phone", header: "Phone", cell: (c) => <span className="tabular">{c.phone}</span> },
                        { key: "id", header: "ID no.", cell: (c) => <span className="tabular text-muted">{mask(c.national_id_or_passport)}</span>, hideOnMobile: true },
                        { key: "lic", header: "Licence expiry", cell: (c) => fmtDate(c.licence_expiry_date), hideOnMobile: true },
                        { key: "bal", header: "Outstanding", align: "right", cell: (c) => <Money value={c.outstanding_balance} className={c.outstanding_balance > 0 ? "text-danger" : ""} /> },
                        { key: "risk", header: "Risk", cell: (c) => <StatusBadge kind="risk" value={c.risk_status} /> },
                    ]}
                />
                </>)}
            </Card>
        </>
    );
}
