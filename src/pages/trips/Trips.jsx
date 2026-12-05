import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPinIcon, PathIcon, PlusIcon } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCustomers, useDrivers, useLookup, useTrips, useVehicles } from "../../hooks/queries.js";
import { fmtDateTime, label, money } from "../../lib/format.js";
import { TRIP_STATUS } from "../../lib/enums.js";
import { Card, CardHeader, Kpi, Mono, Money, PageHeader, Plate, StatusBadge, Tabs } from "../../components/ui/Display.jsx";
import { ButtonLink } from "../../components/ui/Button.jsx";
import { DataTable } from "../../components/ui/DataTable.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

export default function Trips() {
    const { can, currency } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState("ALL");
    const trips = useTrips();
    const vehicles = useVehicles({}, { enabled: can("vehicle.view") });
    const drivers = useDrivers({}, { enabled: can("driver.view") });
    const customers = useCustomers({}, { enabled: can("customer.view") });
    const vehicleById = useLookup(vehicles.data);
    const driverById = useLookup(drivers.data);
    const customerById = useLookup(customers.data);

    const all = [...(trips.data ?? [])].sort((a, b) => new Date(b.planned_start) - new Date(a.planned_start));
    const rows = all.filter((t) => status === "ALL" || t.status === status);
    const activeTrips = all.filter((t) => ["DISPATCHED", "IN_TRANSIT"].includes(t.status));
    const onRoad = activeTrips.length;
    const revenue = all.reduce((s, t) => s + Number(t.revenue || 0), 0);
    const margin = all.reduce((s, t) => s + Number(t.trip_margin || 0), 0);

    return (
        <>
            <PageHeader
                overline="Operate"
                title="Trips"
                description="Truck jobs with route, cargo, driver, costs and margin."
                actions={can("trip.create") && <ButtonLink to="/trips/new" variant="primary" icon={PlusIcon}>New trip</ButtonLink>}
            />
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Kpi featured label="Trucks on the road" value={onRoad} icon={PathIcon} />
                <Kpi label="Trip revenue" value={money(revenue, currency)} />
                <Kpi label="Trip margin" value={money(margin, currency)} tone={margin >= 0 ? "green" : "danger"} />
            </div>
            {activeTrips.length > 0 && (
                <Card className="mb-6">
                    <CardHeader title="Active route corridors" description="Live dispatched and in-transit trucks across routes (SRS 13.2)." />
                    <div className="grid gap-3 md:grid-cols-2">
                        {activeTrips.slice(0, 4).map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => navigate(`/trips/${t.id}`)}
                                className="flex flex-col gap-2 rounded-xl border border-line bg-sunken/40 p-3.5 text-left transition hover:border-line-strong cursor-pointer"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2">
                                        {vehicleById.get(t.truck_id) && <Plate>{vehicleById.get(t.truck_id).plate_number}</Plate>}
                                        <Mono>{t.trip_number}</Mono>
                                    </span>
                                    <StatusBadge kind="trip" value={t.status} />
                                </div>
                                <div className="flex items-center gap-2 text-xs text-ink">
                                    <MapPinIcon className="size-4 shrink-0 text-amber" aria-hidden />
                                    <span className="font-medium truncate">{t.origin}</span>
                                    <span className="text-muted">→</span>
                                    {t.stops?.length > 0 && <span className="text-muted">({t.stops.length} stop{t.stops.length > 1 ? "s" : ""}) →</span>}
                                    <span className="font-medium truncate">{t.destination}</span>
                                </div>
                                <p className="text-xs text-muted">{driverById.get(t.driver_id)?.full_name ?? "Unassigned"} · {t.cargo_weight_tonnes} t</p>
                            </button>
                        ))}
                    </div>
                </Card>
            )}
            <Card padded={false}>
                <Tabs
                    className="px-2"
                    value={status}
                    onChange={setStatus}
                    tabs={[["ALL", "All", all.length], ...TRIP_STATUS.map((s) => [s, label(s), all.filter((t) => t.status === s).length])]}
                />
                <DataTable
                    query={trips}
                    rows={rows}
                    onRowClick={(t) => navigate(`/trips/${t.id}`)}
                    empty={<EmptyState icon={PathIcon} title="No trips" description={can("trip.create") ? "Create a trip to dispatch a truck." : undefined} />}
                    columns={[
                        { key: "no", header: "Trip", cell: (t) => <Mono>{t.trip_number}</Mono> },
                        { key: "truck", header: "Truck", cell: (t) => (vehicleById.get(t.truck_id) ? <Plate>{vehicleById.get(t.truck_id).plate_number}</Plate> : "—") },
                        { key: "route", header: "Route", cell: (t) => `${t.origin} → ${t.destination}` },
                        { key: "cargo", header: "Cargo", cell: (t) => `${label(t.cargo_type)} · ${t.cargo_weight_tonnes} t`, hideOnMobile: true },
                        { key: "driver", header: "Driver", cell: (t) => driverById.get(t.driver_id)?.full_name ?? "—", hideOnMobile: true },
                        { key: "cust", header: "Customer", cell: (t) => customerById.get(t.customer_id)?.name ?? "—", hideOnMobile: true },
                        { key: "start", header: "Start", cell: (t) => fmtDateTime(t.planned_start) },
                        { key: "rev", header: "Revenue", align: "right", cell: (t) => <Money value={t.revenue} /> },
                        { key: "margin", header: "Margin", align: "right", cell: (t) => <Money value={t.trip_margin} className={t.trip_margin < 0 ? "text-danger" : "text-green"} /> },
                        { key: "st", header: "Status", cell: (t) => <StatusBadge kind="trip" value={t.status} /> },
                    ]}
                />
            </Card>
        </>
    );
}
