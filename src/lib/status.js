import {
    ArchiveIcon,
    CheckCircleIcon,
    ClockIcon,
    KeyIcon,
    MagnifyingGlassIcon,
    ProhibitIcon,
    WarningIcon,
    WrenchIcon,
} from "@phosphor-icons/react";


export const VEHICLE_STATUS_META = {
    AVAILABLE: { label: "Available", tone: "green", bar: "bg-st-available", icon: CheckCircleIcon },
    RESERVED: { label: "Reserved", tone: "blue", bar: "bg-st-reserved", icon: ClockIcon },
    RENTED: { label: "Rented", tone: "amber", bar: "bg-st-rented", icon: KeyIcon, onAmber: true },
    RETURNED: { label: "Returned", tone: "info", bar: "bg-st-reserved", icon: MagnifyingGlassIcon },
    UNDER_INSPECTION: { label: "Under inspection", tone: "info", bar: "bg-st-reserved", icon: MagnifyingGlassIcon },
    UNDER_MAINTENANCE: {
        label: "Maintenance",
        tone: "violet",
        bar: "bg-st-maintenance pattern-stripes",
        icon: WrenchIcon,
    },
    ACCIDENT: { label: "Accident", tone: "danger", bar: "bg-st-accident", icon: WarningIcon },
    OUT_OF_SERVICE: { label: "Out of service", tone: "neutral", bar: "bg-st-out pattern-dots", icon: ProhibitIcon },
    SOLD_ARCHIVED: { label: "Sold / archived", tone: "neutral", bar: "bg-st-out", icon: ArchiveIcon },
};


export const isOutOnRent = (contract) => ["ACTIVE", "AMENDED"].includes(contract?.status);


export const STATUS_TONES = {
    booking: {
        DRAFT: "neutral",
        CONFIRMED: "blue",
        ACTIVE: "amber",
        COMPLETED: "green",
        CANCELLED: "neutral",
        NO_SHOW: "danger",
    },
    contract: {
        DRAFT: "neutral",
        ACTIVE: "amber",
        RETURNED: "blue",
        CLOSED: "green",
        AMENDED: "violet",
        CANCELLED: "neutral",
    },
    invoice: { DRAFT: "neutral", ISSUED: "blue", PAID: "green", PARTIALLY_PAID: "warning", VOID: "neutral" },
    payment: { PENDING: "warning", COMPLETED: "green", FAILED: "danger", REFUNDED: "neutral" },
    deposit: { HELD: "blue", APPLIED: "green", REFUNDED: "neutral", FORFEITED: "danger" },
    workOrder: {
        DRAFT: "neutral",
        SCHEDULED: "blue",
        IN_PROGRESS: "violet",
        COMPLETED: "green",
        CANCELLED: "neutral",
    },
    driver: { AVAILABLE: "green", ASSIGNED: "amber", ON_LEAVE: "blue", INACTIVE: "neutral" },
    trip: {
        DRAFT: "neutral",
        DISPATCHED: "blue",
        IN_TRANSIT: "amber",
        DELIVERED: "green",
        CLOSED: "neutral",
        CANCELLED: "neutral",
    },
    damage: {
        REPORTED: "danger",
        UNDER_ASSESSMENT: "warning",
        APPROVED: "blue",
        UNDER_REPAIR: "violet",
        REPAIRED: "green",
        INSURANCE_CLAIM: "blue",
        CUSTOMER_CHARGED: "amber",
        CLOSED: "neutral",
    },
    incident: {
        REPORTED: "danger",
        UNDER_INVESTIGATION: "warning",
        RESOLVED: "green",
        RECHARGED: "amber",
        CLOSED: "neutral",
    },
    claim: {
        SUBMITTED: "blue",
        UNDER_REVIEW: "warning",
        APPROVED: "amber",
        REJECTED: "danger",
        SETTLED: "green",
    },
    severity: { LOW: "neutral", MEDIUM: "warning", HIGH: "danger", CRITICAL: "danger" },
    risk: { CLEAR: "green", WATCH: "warning", BLACKLISTED: "danger" },
    tenant: { PENDING_APPROVAL: "warning", ACTIVE: "green", SUSPENDED: "danger", REJECTED: "neutral" },
    user: { ACTIVE: "green", INACTIVE: "neutral", SUSPENDED: "danger" },
    approval: { PENDING: "warning", APPROVED: "green", REJECTED: "danger" },
    transfer: {
        PENDING: "warning",
        APPROVED: "blue",
        IN_TRANSIT: "amber",
        COMPLETED: "green",
        CANCELLED: "neutral",
        REJECTED: "danger",
    },
    schedule: { OK: "green", DUE_SOON: "warning", OVERDUE: "danger", INACTIVE: "neutral", ACTIVE: "green" },
};
