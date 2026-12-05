import {
    CheckSquareOffsetIcon,
    ClockCountdownIcon,
    FileTextIcon,
    KeyReturnIcon,
    ReceiptIcon,
    ShieldWarningIcon,
    WarningIcon,
    WrenchIcon,
} from "@phosphor-icons/react";


const vehicleDocs = (a) => (a.vehicle_id ? `/fleet/${a.vehicle_id}#documents` : "/fleet");

export const ALERT_TYPES = {
    RENTAL_OVERDUE: { icon: ClockCountdownIcon, perm: "contract.view", to: (a) => `/rentals/${a.reference_id}`, action: "Open rental" },
    RETURN_DUE_TODAY: { icon: KeyReturnIcon, perm: "contract.view", to: (a) => `/rentals/${a.reference_id}`, action: "Open rental" },
    DOCUMENT_EXPIRED: { icon: FileTextIcon, perm: "vehicle.view", to: vehicleDocs, action: "Open documents" },
    DOCUMENT_EXPIRING: { icon: FileTextIcon, perm: "vehicle.view", to: vehicleDocs, action: "Open documents" },
    INSURANCE_EXPIRED: { icon: ShieldWarningIcon, perm: "vehicle.view", to: vehicleDocs, action: "Open documents" },
    INSURANCE_EXPIRING: { icon: ShieldWarningIcon, perm: "vehicle.view", to: vehicleDocs, action: "Open documents" },
    PAYMENT_OUTSTANDING: { icon: ReceiptIcon, perm: "invoice.view", to: (a) => `/finance/invoices/${a.reference_id}`, action: "Open invoice" },
    APPROVAL_PENDING: { icon: CheckSquareOffsetIcon, perm: "approval.view", to: () => "/approvals", action: "Review" },
    SERVICE_DUE: { icon: WrenchIcon, perm: "maintenance.view", to: () => "/maintenance", action: "Book service" },
    DAMAGE_REPORTED: { icon: WarningIcon, perm: "damage.view", to: () => "/damage", action: "Assess" },
};

const FALLBACK = { icon: WarningIcon, perm: null, to: () => null, action: "Open" };

export const alertConfig = (a) => ALERT_TYPES[a.alert_type] ?? FALLBACK;


export const alertKey = (a) => `${a.alert_type}:${a.reference_id ?? ""}:${a.occurred_at ?? ""}:${a.count ?? 1}`;


export function timeFrom(value) {
    if (!value) return "";
    const diff = new Date(value).getTime() - Date.now();
    const abs = Math.abs(diff);
    const mins = Math.round(abs / 60000);
    const text =
        mins < 1 ? "now" : mins < 60 ? `${mins} min` : mins < 1440 ? `${Math.round(mins / 60)} h` : `${Math.round(mins / 1440)} d`;
    if (text === "now") return "just now";
    return diff > 0 ? `in ${text}` : `${text} ago`;
}
