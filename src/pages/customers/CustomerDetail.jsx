import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowLeftIcon,
    CalendarPlusIcon,
    DownloadSimpleIcon,
    EraserIcon,
    PencilSimpleIcon,
    ShieldWarningIcon,
    UserPlusIcon,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApiMutation, useBookings, useCustomer, useCustomerDrivers, useCustomerStatement, useDeposits } from "../../hooks/queries.js";
import { addCustomerDriver, anonymiseCustomer, exportCustomer, setRiskStatus } from "../../api/customers.js";
import CommunicationLog from "../../components/CommunicationLog.jsx";
import toast from "react-hot-toast";
import { apiError } from "../../lib/http.js";
import { fmtDate, fmtDateTime, label, mask } from "../../lib/format.js";
import { RISK_STATUS } from "../../lib/enums.js";
import { compact, customerDriverSchema, riskSchema } from "../../validations/schemas.js";
import { Card, CardHeader, DescriptionList, Kpi, Money, Mono, PageHeader, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { FormGrid, SelectField, TextField, TextareaField } from "../../components/ui/Form.jsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState, ErrorState, Notice, Spinner } from "../../components/ui/Feedback.jsx";

function RiskModal({ customer, open, onClose }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(riskSchema), defaultValues: { risk_status: customer.risk_status, risk_notes: "" } });
    const save = useApiMutation((d, tenantId) => setRiskStatus(tenantId, customer.id, d), {
        success: "Risk status updated",
        invalidate: ["customer", "customers"],
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title="Risk status"
            description="Blacklisted customers can't book; Watch needs manager approval (CUS-06)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Save</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <SelectField label="Status" options={RISK_STATUS} {...register("risk_status")} />
                <TextareaField label="Reason" required rows={3} {...register("risk_notes")} error={errors.risk_notes} />
            </div>
        </Modal>
    );
}

function DriverModal({ customer, open, onClose }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ resolver: zodResolver(customerDriverSchema), defaultValues: { full_name: "", phone: "", licence_number: "", licence_expiry_date: "", licence_classes: "" } });
    const save = useApiMutation(
        (d, tenantId) =>
            addCustomerDriver(tenantId, customer.id, compact({ ...d, customer_id: customer.id, licence_classes: d.licence_classes ? d.licence_classes.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) : [] })),
        { success: "Driver added", invalidate: ["customer-drivers"], onSuccess: onClose }
    );
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add a driver"
            description="Additional or approved drivers, each with a verified licence (CUS-07)."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" loading={save.isPending} onClick={handleSubmit((d) => save.mutate(d))}>Add driver</Button>
                </>
            }
        >
            <FormGrid>
                <TextField label="Full name" required {...register("full_name")} error={errors.full_name} />
                <TextField label="Phone" type="tel" required {...register("phone")} error={errors.phone} />
                <TextField label="Licence no." required {...register("licence_number")} error={errors.licence_number} />
                <TextField label="Licence expiry" type="date" required {...register("licence_expiry_date")} error={errors.licence_expiry_date} />
                <TextField label="Classes" placeholder="B, C" {...register("licence_classes")} />
            </FormGrid>
        </Modal>
    );
}

export default function CustomerDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { can } = useAuth();
    const [tab, setTab] = useState("rentals");
    const [modal, setModal] = useState(null);
    const customer = useCustomer(id);
    const drivers = useCustomerDrivers(id);
    const bookings = useBookings({ customer_id: id }, { enabled: can("booking.view") });
    const statement = useCustomerStatement(id, { enabled: can("invoice.view") });
    const deposits = useDeposits({ customer_id: id }, { enabled: can("deposit.view") });

    const { tenantId } = useAuth();
    const anonymise = useApiMutation(() => anonymiseCustomer(tenantId, id), {
        success: "Personal details removed",
        invalidate: ["customer", "customers"],
        onSuccess: () => setModal(null),
    });
    const downloadData = async () => {
        try {
            const data = await exportCustomer(tenantId, id);
            const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `customer-data-${id.slice(0, 8)}.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    if (customer.isLoading) return <Spinner />;
    if (customer.isError) return <ErrorState error={customer.error} onRetry={customer.refetch} />;
    const c = customer.data;
    const sensitive = can("customer.view_sensitive");
    const aging = statement.data?.aging;
    const held = (deposits.data ?? []).reduce((s, d) => s + Number(d.held_amount || 0), 0);
    const lifetime = (statement.data?.invoices ?? []).filter((i) => i.invoice_type === "INVOICE").reduce((s, i) => s + Number(i.grand_total || 0), 0);

    return (
        <>
            <Link to="/customers" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
                <ArrowLeftIcon className="size-4" /> Customers
            </Link>
            <PageHeader
                overline={label(c.customer_type)}
                title={c.name}
                actions={
                    <>
                        {can("customer.risk_manage") && <Button icon={ShieldWarningIcon} onClick={() => setModal("risk")}>Risk status</Button>}
                        {can("customer.view_sensitive") && <Button icon={DownloadSimpleIcon} onClick={downloadData}>Export data</Button>}
                        {can("customer.delete") && !c.anonymised_at && <Button icon={EraserIcon} onClick={() => setModal("anonymise")}>Anonymise</Button>}
                        {can("customer.update") && !c.anonymised_at && <ButtonLink to={`/customers/${id}/edit`} icon={PencilSimpleIcon}>Edit</ButtonLink>}
                        {can("booking.create") && c.risk_status !== "BLACKLISTED" && (
                            <ButtonLink to={`/bookings/new?customer=${id}`} variant="primary" icon={CalendarPlusIcon}>New booking</ButtonLink>
                        )}
                    </>
                }
            >
                <div className="mt-2 flex items-center gap-2">
                    <StatusBadge kind="risk" value={c.risk_status} />
                    {c.risk_notes && <span className="text-sm text-muted">{c.risk_notes}</span>}
                </div>
            </PageHeader>

            {c.anonymised_at && <Notice tone="info" className="mb-6" title="Anonymised">Personal details were removed on {fmtDate(c.anonymised_at)}. Invoices and payments are kept for the legal retention period.</Notice>}
            {c.risk_status === "BLACKLISTED" && <Notice tone="danger" className="mb-6" title="Blacklisted">This customer cannot book (BR-12).</Notice>}

            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi featured label="Outstanding" value={<Money value={c.outstanding_balance} />} />
                <Kpi label="Deposits held" value={<Money value={held} />} />
                <Kpi label="Lifetime billed" value={<Money value={lifetime} />} />
                <Kpi label="Credit limit" value={<Money value={c.credit_limit} />} />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader title="Details" />
                    <DescriptionList
                        cols={1}
                        items={[
                            ["Phone", c.phone],
                            ["Email", c.email],
                            c.trade_name && ["Company", c.trade_name],
                            c.tin_number && ["TIN", c.tin_number],
                            ["ID or passport", sensitive ? c.national_id_or_passport : mask(c.national_id_or_passport)],
                            ["Driving licence", sensitive ? c.driving_licence_number : mask(c.driving_licence_number)],
                            ["Licence expiry", fmtDate(c.licence_expiry_date)],
                            ["Classes", (c.licence_classes ?? []).join(", ")],
                            ["Date of birth", fmtDate(c.date_of_birth)],
                            ["Tax exempt", c.is_tax_exempt ? "Yes" : "No"],
                            ["Marketing", c.marketing_consent ? `Agreed ${fmtDate(c.consent_recorded_at)}` : "No consent"],
                            ["Customer since", fmtDate(c.created_at)],
                        ]}
                    />
                </Card>

                <Card padded={false} className="lg:col-span-2">
                    <Tabs
                        className="px-2"
                        value={tab}
                        onChange={setTab}
                        tabs={[
                            ["rentals", "Bookings"],
                            ["statement", "Statement"],
                            ["drivers", "Drivers"],
                            ["log", "Contact log"],
                        ]}
                    />
                    {tab === "rentals" && (
                        <DataTable
                            query={bookings}
                            onRowClick={(b) => navigate(`/bookings/${b.id}`)}
                            empty={<EmptyState title="No bookings yet" className="py-8" />}
                            columns={[
                                { key: "no", header: "Booking", cell: (b) => <Mono>{b.booking_number}</Mono> },
                                { key: "start", header: "Pickup", cell: (b) => fmtDateTime(b.start_datetime) },
                                { key: "amt", header: "Quote", align: "right", cell: (b) => <Money value={b.quoted_amount} /> },
                                { key: "st", header: "Status", cell: (b) => <StatusBadge kind="booking" value={b.status} /> },
                            ]}
                        />
                    )}
                    {tab === "statement" &&
                        (statement.isLoading ? (
                            <Spinner />
                        ) : statement.isError ? (
                            <ErrorState error={statement.error} onRetry={statement.refetch} />
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-4 border-b border-line p-4 sm:grid-cols-5 md:px-6">
                                    {[
                                        ["0–30 days", aging.current],
                                        ["31–60", aging.days_30],
                                        ["61–90", aging.days_60],
                                        ["90+", aging.days_90_plus],
                                        ["Total", aging.total_outstanding],
                                    ].map(([k, v]) => (
                                        <div key={k}>
                                            <p className="text-sm text-muted">{k}</p>
                                            <p className={`font-semibold tabular ${k === "90+" && v > 0 ? "text-danger" : "text-ink"}`}><Money value={v} /></p>
                                        </div>
                                    ))}
                                </div>
                                <DataTable
                                    rows={statement.data.invoices}
                                    onRowClick={(i) => navigate(`/finance/invoices/${i.id}`)}
                                    empty={<EmptyState title="No invoices" className="py-8" />}
                                    columns={[
                                        { key: "no", header: "Invoice", cell: (i) => <Mono>{i.invoice_number}</Mono> },
                                        { key: "date", header: "Issued", cell: (i) => fmtDate(i.issue_date) },
                                        { key: "tot", header: "Total", align: "right", cell: (i) => <Money value={i.grand_total} /> },
                                        { key: "bal", header: "Balance", align: "right", cell: (i) => <Money value={i.balance_due} /> },
                                        { key: "st", header: "Status", cell: (i) => <StatusBadge kind="invoice" value={i.status} /> },
                                    ]}
                                />
                            </>
                        ))}
                    {tab === "log" && <CommunicationLog customerId={id} />}
                    {tab === "drivers" && (
                        <>
                            {can("customer.update") && (
                                <div className="flex justify-end border-b border-line p-3">
                                    <Button size="sm" icon={UserPlusIcon} onClick={() => setModal("driver")}>Add driver</Button>
                                </div>
                            )}
                            <DataTable
                                query={drivers}
                                empty={<EmptyState title="No additional drivers" className="py-8" />}
                                columns={[
                                    { key: "n", header: "Name", cell: (d) => d.full_name },
                                    { key: "p", header: "Phone", cell: (d) => d.phone },
                                    { key: "l", header: "Licence", cell: (d) => (sensitive ? d.licence_number : mask(d.licence_number)) },
                                    {
                                        key: "e",
                                        header: "Expiry",
                                        cell: (d) => <span className={new Date(d.licence_expiry_date) < new Date() ? "text-danger" : ""}>{fmtDate(d.licence_expiry_date)}</span>,
                                    },
                                ]}
                            />
                        </>
                    )}
                </Card>
            </div>
            <ConfirmDialog open={modal === "anonymise"} onClose={() => setModal(null)} onConfirm={() => anonymise.mutate()} loading={anonymise.isPending} danger title="Anonymise this customer?" confirmLabel="Remove personal details">
                Name, phone, email, ID, licence and birth date are wiped for good. Invoices and payments stay, linked to an anonymous record. Only possible when nothing is open or owed.
            </ConfirmDialog>
            {modal === "risk" && <RiskModal customer={c} open onClose={() => setModal(null)} />}
            <DriverModal customer={c} open={modal === "driver"} onClose={() => setModal(null)} />
        </>
    );
}
