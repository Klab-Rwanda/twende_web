export const VEHICLE_STATUS = [
    "AVAILABLE",
    "RESERVED",
    "RENTED",
    "RETURNED",
    "UNDER_INSPECTION",
    "UNDER_MAINTENANCE",
    "ACCIDENT",
    "OUT_OF_SERVICE",
    "SOLD_ARCHIVED",
];
export const VEHICLE_CLASS = ["CAR", "TRUCK"];
export const BODY_TYPE = [
    "SEDAN",
    "HATCHBACK",
    "SUV",
    "FOUR_BY_FOUR",
    "VAN",
    "MINIBUS",
    "PICKUP",
    "LIGHT_TRUCK",
    "HEAVY_TRUCK",
    "FLATBED",
    "BOX_TRUCK",
    "TIPPER",
    "TANKER",
];
export const TRANSMISSION = ["AUTOMATIC", "MANUAL"];
export const FUEL_TYPE = ["PETROL", "DIESEL", "HYBRID", "ELECTRIC"];
export const OWNERSHIP = ["OWNED", "LEASED", "CONSIGNED"];
export const DOCUMENT_TYPE = ["INSURANCE", "REGISTRATION", "INSPECTION", "COMMERCIAL_PERMIT", "OTHER"];
export const FUEL_POLICY = ["FULL_TO_FULL", "SAME_TO_SAME", "FREE_TANK"];

export const CUSTOMER_TYPE = ["INDIVIDUAL", "CORPORATE", "GOVERNMENT_NGO"];
export const RISK_STATUS = ["CLEAR", "WATCH", "BLACKLISTED"];

export const RENTAL_TYPE = ["SELF_DRIVE", "CHAUFFEUR", "TRUCK_TRIP"];
export const BOOKING_SOURCE = ["WALK_IN", "PHONE", "WHATSAPP", "PORTAL", "CORPORATE"];
export const BOOKING_STATUS = ["DRAFT", "CONFIRMED", "ACTIVE", "COMPLETED", "CANCELLED", "NO_SHOW"];
export const CONTRACT_STATUS = ["DRAFT", "ACTIVE", "RETURNED", "CLOSED", "AMENDED", "CANCELLED"];
export const CONTRACT_LINE_TYPE = [
    "RENTAL_CHARGE",
    "EXCESS_KM",
    "FUEL_SHORTAGE",
    "DAMAGE",
    "LATE_RETURN",
    "CLEANING",
    "DRIVER_ALLOWANCE",
    "FINE_RECHARGE",
    "EXTRA",
];

export const INVOICE_TYPE = ["INVOICE", "CREDIT_NOTE", "DEBIT_NOTE"];
export const INVOICE_STATUS = ["DRAFT", "ISSUED", "PAID", "PARTIALLY_PAID", "VOID"];
export const PAYMENT_METHOD = ["MTN_MOMO", "AIRTEL_MONEY", "CREDIT_CARD", "BANK_TRANSFER", "CASH", "CORPORATE_CREDIT"];
export const MOMO_METHODS = ["MTN_MOMO", "AIRTEL_MONEY"];
export const PAYMENT_STATUS = ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];
export const DEPOSIT_STATUS = ["HELD", "APPLIED", "REFUNDED", "FORFEITED"];

export const WORK_ORDER_TYPE = ["PREVENTIVE", "CORRECTIVE", "INSPECTION"];
export const WORK_ORDER_STATUS = ["DRAFT", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

export const DRIVER_STATUS = ["AVAILABLE", "ASSIGNED", "ON_LEAVE", "INACTIVE"];
export const CARGO_TYPE = [
    "DRY_GOODS",
    "PERISHABLES",
    "BUILDING_MATERIALS",
    "FUEL_LIQUIDS",
    "CONTAINER",
    "HEAVY_MACHINERY",
    "GENERAL",
];
export const TRIP_STATUS = ["DRAFT", "DISPATCHED", "IN_TRANSIT", "DELIVERED", "CLOSED", "CANCELLED"];
export const TRIP_COST_TYPE = [
    "FUEL",
    "TOLL",
    "BORDER_FEE",
    "DRIVER_ALLOWANCE",
    "PARKING",
    "LOADING",
    "WEIGHBRIDGE",
    "OTHER",
];

export const DAMAGE_TYPE = ["SCRATCH", "DENT", "CRACK", "TEAR", "PUNCTURE", "MECHANICAL", "OTHER"];
export const DAMAGE_SEVERITY = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
export const DAMAGE_LIABILITY = ["CUSTOMER", "COMPANY", "THIRD_PARTY", "UNRESOLVED"];
export const DAMAGE_STATUS = [
    "REPORTED",
    "UNDER_ASSESSMENT",
    "APPROVED",
    "UNDER_REPAIR",
    "REPAIRED",
    "INSURANCE_CLAIM",
    "CUSTOMER_CHARGED",
    "CLOSED",
];
export const INCIDENT_TYPE = ["ACCIDENT", "TRAFFIC_VIOLATION", "THEFT", "BREAKDOWN", "CUSTOMER_COMPLAINT", "OTHER"];
export const CLAIM_STATUS = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "SETTLED"];

export const TENANT_STATUS = ["PENDING_APPROVAL", "ACTIVE", "SUSPENDED", "REJECTED"];
export const USER_STATUS = ["ACTIVE", "INACTIVE", "SUSPENDED"];


export const CHECKLIST_ITEMS = [
    ["exterior", "Exterior body"],
    ["interior", "Interior and seats"],
    ["tyres", "Tyres"],
    ["windows", "Windows and windscreen"],
    ["lights", "Lights and indicators"],
    ["mirrors", "Mirrors"],
    ["dashboard_warnings", "No dashboard warnings"],
    ["spare_tyre", "Spare tyre"],
    ["jack", "Jack"],
    ["tools", "Tools"],
    ["first_aid_kit", "First aid kit"],
    ["fire_extinguisher", "Fire extinguisher"],
    ["documents", "Vehicle documents"],
];


export const TRUCK_CHECKLIST_ITEMS = [
    ["load_check", "Load secured"],
    ["straps", "Straps"],
    ["tarpaulin", "Tarpaulin"],
];


export const REQUIRED_PHOTOS = [
    ["front", "Front"],
    ["rear", "Rear"],
    ["left", "Left side"],
    ["right", "Right side"],
    ["interior", "Interior"],
    ["odometer", "Odometer"],
    ["fuel_gauge", "Fuel gauge"],
];

export const ROLE_CODES = {
    SYSTEM_ADMINISTRATOR: "SYSTEM_ADMINISTRATOR",
    OWNER: "OWNER",
    RENTAL_MANAGER: "RENTAL_MANAGER",
    RENTAL_OFFICER: "RENTAL_OFFICER",
    FLEET_MANAGER: "FLEET_MANAGER",
    FINANCE_OFFICER: "FINANCE_OFFICER",
    DRIVER: "DRIVER",
    CUSTOMER: "CUSTOMER",
};


export const MOBILE_ONLY_ROLES = ["DRIVER", "CUSTOMER"];
