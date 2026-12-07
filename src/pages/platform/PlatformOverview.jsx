import { useNavigate } from "react-router-dom";
import { BuildingsIcon, CheckCircleIcon, ClockIcon, ProhibitIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAllTenants, usePendingCompanies } from "../../hooks/queries.js";
import { fmtDate } from "../../lib/format.js";
import { Card, CardHeader, Kpi, PageHeader } from "../../components/ui/Display.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

export default function PlatformOverview() {
    const { user, can } = useAuth();
    const navigate = useNavigate();
    const pending = usePendingCompanies({ enabled: can("platform.manage") });
    const tenants = useAllTenants({ enabled: can("tenant.view") });
    const companies = (tenants.data ?? []).filter((t) => !t.is_platform);
    const count = (s) => companies.filter((t) => t.status === s).length;

    return (
        <>
            <PageHeader
                overline="Twende platform"
                title={`Welcome, ${user?.name?.split(" ")[0]}`}
                description="Approve rental companies and keep the platform healthy."
                actions={
                    can("platform.manage") && (
                        <ButtonLink to="/platform/companies" variant="primary" icon={BuildingsIcon}>
                            Review companies
                        </ButtonLink>
                    )
                }
            />
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi featured label="Waiting for approval" value={pending.data?.length ?? "—"} icon={ClockIcon} tone="amber" />
                <Kpi label="Active companies" value={tenants.data ? count("ACTIVE") : "—"} icon={CheckCircleIcon} tone="green" />
                <Kpi label="Suspended" value={tenants.data ? count("SUSPENDED") : "—"} icon={ProhibitIcon} tone="danger" />
                <Kpi label="All companies" value={tenants.data ? companies.length : "—"} icon={BuildingsIcon} />
            </div>
            <Card padded={false}>
                <div className="px-4 pt-4 md:px-6 md:pt-5">
                    <CardHeader title="Applications waiting" description="Newest applications first." />
                </div>
                <DataTable
                    query={pending}
                    onRowClick={() => navigate("/platform/companies")}
                    columns={[
                        { key: "name", header: "Company", cell: (t) => <span className="font-semibold">{t.name}</span> },
                        { key: "contact", header: "Contact", cell: (t) => t.contact_phone || t.contact_email || "—" },
                        { key: "country", header: "Country", cell: (t) => t.country },
                        { key: "date", header: "Applied", cell: (t) => fmtDate(t.created_at) },
                    ]}
                    empty={<EmptyState icon={CheckCircleIcon} title="No applications waiting" description="New company applications appear here." />}
                />
            </Card>
        </>
    );
}
