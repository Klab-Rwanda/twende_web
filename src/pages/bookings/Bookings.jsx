import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardTextIcon, DownloadSimpleIcon, PlusIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useBookings, useCategories, useCustomers, useLookup, useVehicles } from "../../hooks/queries.js";
import { downloadCsv, fmtDateTime, label } from "../../lib/format.js";
import { BOOKING_STATUS } from "../../lib/enums.js";
import { Card, Money, Mono, PageHeader, Plate, StatusBadge, SummaryStrip, Tabs } from "../../components/ui/Display.jsx";
import { Button, ButtonLink } from "../../components/ui/Button.jsx";
import { Field, Input } from "../../components/ui/Form.jsx";
import { DataTable, Toolbar } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

export default function Bookings() {
    const { can } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState("ALL");
    const [q, setQ] = useState("");
    const bookings = useBookings();
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const categories = useCategories();
    const customerById = useLookup(customers.data);
    const vehicleById = useLookup(vehicles.data);
    const categoryById = useLookup(categories.data);

    const all = [...(bookings.data ?? [])].sort((a, b) => new Date(b.start_datetime) - new Date(a.start_datetime));
    const counts = Object.fromEntries(BOOKING_STATUS.map((s) => [s, all.filter((b) => b.status === s).length]));
    const term = q.trim().toLowerCase();
    const rows = all
        .filter((b) => status === "ALL" || b.status === status)
        .filter(
            (b) =>
                !term ||
                b.booking_number.toLowerCase().includes(term) ||
                customerById.get(b.customer_id)?.name.toLowerCase().includes(term) ||
                vehicleById.get(b.vehicle_id)?.plate_number.toLowerCase().replace(/\s/g, "").includes(term.replace(/\s/g, ""))
        );

    return (
        <>
            <PageHeader
                overline="Operate"
                title="Bookings"
                description="Reservations from walk-ins, calls, WhatsApp and corporate clients."
                actions={
                    can("booking.create") && (
                        <ButtonLink to="/bookings/new" variant="primary" icon={PlusIcon}>
                            New booking
                        </ButtonLink>
                    )
                }
            />
            <SummaryStrip
                loading={bookings.isLoading}
                items={[
                    ["Bookings", all.length],
                    ["Confirmed", counts.CONFIRMED ?? 0],
                    ["Awaiting a vehicle", counts.DRAFT ?? 0],
                    ["Completed", counts.COMPLETED ?? 0],
                ]}
            />
            <Card padded={false}>
                <Tabs
                    className="px-2"
                    value={status}
                    onChange={setStatus}
                    tabs={[["ALL", "All", all.length], ...BOOKING_STATUS.map((s) => [s, label(s), counts[s]])]}
                />
                <Toolbar>
                    <Field label="Search" className="w-full sm:w-80">
                        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Booking number, customer or plate" />
                    </Field>
                </Toolbar>
                <DataTable
                    query={bookings}
                    rows={rows}
                    onRowClick={(b) => navigate(`/bookings/${b.id}`)}
                    bulkActions={(selected, clear) => (
                        <Button
                            size="sm"
                            variant="secondary"
                            icon={DownloadSimpleIcon}
                            onClick={() => {
                                downloadCsv(
                                    "twende-bookings.csv",
                                    [
                                        { header: "Booking", value: (b) => b.booking_number },
                                        { header: "Customer", value: (b) => customerById.get(b.customer_id)?.name ?? "" },
                                        { header: "Vehicle", value: (b) => vehicleById.get(b.vehicle_id)?.plate_number ?? "" },
                                        { header: "Pickup", value: (b) => b.start_datetime },
                                        { header: "Return", value: (b) => b.end_datetime },
                                        { header: "Quote", value: (b) => b.quoted_amount },
                                        { header: "Status", value: (b) => b.status },
                                    ],
                                    selected
                                );
                                clear();
                            }}
                        >
                            Export {selected.length} CSV
                        </Button>
                    )}
                    empty={
                        <EmptyState
                            icon={ClipboardTextIcon}
                            title={all.length ? "No bookings match" : "No bookings yet"}
                            description={all.length ? "Try another status or search." : "Create the first booking from the availability board or here."}
                        />
                    }
                    columns={[
                        { key: "no", header: "Booking", cell: (b) => <Mono>{b.booking_number}</Mono> },
                        { key: "cust", header: "Customer", cell: (b) => customerById.get(b.customer_id)?.name ?? "—" },
                        {
                            key: "veh",
                            header: "Vehicle",
                            cell: (b) =>
                                b.vehicle_id && vehicleById.get(b.vehicle_id) ? (
                                    <Plate>{vehicleById.get(b.vehicle_id).plate_number}</Plate>
                                ) : (
                                    <span className="text-muted">{categoryById.get(b.category_id)?.name ?? "Category"}</span>
                                ),
                        },
                        { key: "start", header: "Pickup", cell: (b) => fmtDateTime(b.start_datetime) },
                        { key: "end", header: "Return", cell: (b) => fmtDateTime(b.end_datetime), hideOnMobile: true },
                        { key: "type", header: "Type", cell: (b) => label(b.rental_type), hideOnMobile: true },
                        { key: "amt", header: "Quote", align: "right", cell: (b) => <Money value={b.quoted_amount} /> },
                        { key: "status", header: "Status", cell: (b) => <StatusBadge kind="booking" value={b.status} /> },
                    ]}
                />
            </Card>
        </>
    );
}
