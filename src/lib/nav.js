import {
    AddressBookIcon,
    ArrowUUpLeftIcon,
    BuildingsIcon,
    CalendarDotsIcon,
    CarProfileIcon,
    ChartBarIcon,
    ClipboardTextIcon,
    GearSixIcon,
    KeyIcon,
    MapPinIcon,
    PathIcon,
    PiggyBankIcon,
    ReceiptIcon,
    ShieldCheckIcon,
    SparkleIcon,
    SquaresFourIcon,
    TagIcon,
    UsersIcon,
    WalletIcon,
    WarningIcon,
    WrenchIcon,
} from "@phosphor-icons/react";

const ITEMS = {
    dashboard: {
        to: "/",
        label: "Dashboard",
        icon: SquaresFourIcon,
        perms: ["platform.manage", "report.view", "vehicle.view", "booking.view", "contract.view", "invoice.view"],
        end: true,
    },
    overview: { to: "/", label: "Overview", icon: SquaresFourIcon, perms: ["platform.manage"], end: true },
    companies: { to: "/platform/companies", label: "Companies", icon: BuildingsIcon, perms: ["platform.manage"] },
    availability: { to: "/availability", label: "Availability board", icon: CalendarDotsIcon, perms: ["vehicle.view"] },
    bookings: { to: "/bookings", label: "Bookings", icon: ClipboardTextIcon, perms: ["booking.view"] },
    rentals: { to: "/rentals", label: "Active rentals", icon: KeyIcon, perms: ["contract.view"], end: true },
    returns: { to: "/rentals/returns", label: "Returns due", icon: ArrowUUpLeftIcon, perms: ["contract.view"] },
    trips: { to: "/trips", label: "Trips", icon: PathIcon, perms: ["trip.view"] },
    fleet: { to: "/fleet", label: "Fleet", icon: CarProfileIcon, perms: ["vehicle.view"] },
    categories: { to: "/fleet/categories", label: "Categories", icon: TagIcon, perms: ["vehicle.create", "vehicle.update", "rate.manage"] },
    customers: { to: "/customers", label: "Customers", icon: AddressBookIcon, perms: ["customer.view"] },
    drivers: { to: "/drivers", label: "Drivers", icon: UsersIcon, perms: ["driver.view"] },
    maintenance: { to: "/maintenance", label: "Maintenance", icon: WrenchIcon, perms: ["maintenance.view"] },
    damage: { to: "/damage", label: "Damage & incidents", icon: WarningIcon, perms: ["damage.view"] },
    rates: { to: "/rates", label: "Rates", icon: TagIcon, perms: ["rate.manage"] },
    invoices: { to: "/finance/invoices", label: "Invoices", icon: ReceiptIcon, perms: ["invoice.view"] },
    payments: { to: "/finance/payments", label: "Payments", icon: WalletIcon, perms: ["payment.view"] },
    deposits: { to: "/finance/deposits", label: "Deposits", icon: PiggyBankIcon, perms: ["deposit.view"] },
    approvals: { to: "/approvals", label: "Approvals", icon: ShieldCheckIcon, perms: ["approval.view"] },
    reports: { to: "/reports", label: "Reports", icon: ChartBarIcon, perms: ["report.view"] },
    ask: { to: "/ask", label: "Ask your fleet", icon: SparkleIcon, perms: ["report.view"] },
    branches: { to: "/settings?tab=branches", label: "Branches", icon: MapPinIcon, perms: ["branch.view", "branch.create"] },
    users: { to: "/settings?tab=users", label: "Users & roles", icon: UsersIcon, perms: ["user.view"] },
    roles: { to: "/settings?tab=roles", label: "Roles & permissions", icon: ShieldCheckIcon, perms: ["role.manage"] },
    company: { to: "/settings?tab=company", label: "Company & tax", icon: GearSixIcon, perms: ["tenant.manage", "tenant.view"] },
};


const OPERATE = "Operate";
const MANAGE = "Manage";
const MONEY = "Money and insight";
const COMPANY = "Company";


export const NAV = [
    { section: OPERATE, items: [ITEMS.dashboard, ITEMS.availability, ITEMS.bookings, ITEMS.rentals, ITEMS.returns, ITEMS.trips] },
    { section: MANAGE, items: [ITEMS.fleet, ITEMS.categories, ITEMS.customers, ITEMS.drivers, ITEMS.maintenance, ITEMS.damage, ITEMS.rates] },
    { section: MONEY, items: [ITEMS.invoices, ITEMS.payments, ITEMS.deposits, ITEMS.approvals, ITEMS.reports, ITEMS.ask] },
    { section: COMPANY, items: [ITEMS.branches, ITEMS.users, ITEMS.roles, ITEMS.company] },
];

export const PLATFORM_NAV = [
    { section: "Platform", items: [ITEMS.overview, ITEMS.companies, ITEMS.users, ITEMS.roles] },
    { section: OPERATE, items: [ITEMS.availability, ITEMS.bookings, ITEMS.rentals, ITEMS.returns, ITEMS.trips] },
    { section: MANAGE, items: [ITEMS.fleet, ITEMS.categories, ITEMS.customers, ITEMS.drivers, ITEMS.maintenance, ITEMS.damage, ITEMS.rates] },
    { section: MONEY, items: [ITEMS.invoices, ITEMS.payments, ITEMS.deposits, ITEMS.approvals, ITEMS.reports, ITEMS.ask] },
];


const ROLE_NAV = {
    OWNER: [
        { section: OPERATE, items: [ITEMS.dashboard, ITEMS.availability, ITEMS.bookings, ITEMS.rentals, ITEMS.returns, ITEMS.trips] },
        { section: MANAGE, items: [ITEMS.fleet, ITEMS.categories, ITEMS.customers, ITEMS.drivers, ITEMS.maintenance, ITEMS.damage, ITEMS.rates] },
        { section: MONEY, items: [ITEMS.reports, ITEMS.ask, ITEMS.approvals, ITEMS.invoices, ITEMS.payments, ITEMS.deposits] },
        { section: COMPANY, items: [ITEMS.branches, ITEMS.users, ITEMS.roles, ITEMS.company] },
    ],
    RENTAL_MANAGER: [
        { section: OPERATE, items: [ITEMS.dashboard, ITEMS.availability, ITEMS.bookings, ITEMS.rentals, ITEMS.returns] },
        { section: MANAGE, items: [ITEMS.customers, ITEMS.damage] },
        { section: MONEY, items: [ITEMS.approvals, ITEMS.reports, ITEMS.ask] },
    ],
    RENTAL_OFFICER: [
        { section: OPERATE, items: [ITEMS.dashboard, ITEMS.availability, ITEMS.bookings, ITEMS.rentals, ITEMS.returns] },
        { section: MANAGE, items: [ITEMS.customers, ITEMS.damage] },
        { section: MONEY, items: [ITEMS.payments] },
    ],
    FLEET_MANAGER: [
        { section: OPERATE, items: [ITEMS.dashboard, ITEMS.availability, ITEMS.trips] },
        { section: MANAGE, items: [ITEMS.fleet, ITEMS.categories, ITEMS.maintenance, ITEMS.damage, ITEMS.drivers, ITEMS.rates] },
    ],
    FINANCE_OFFICER: [
        { section: OPERATE, items: [ITEMS.dashboard] },
        { section: MONEY, items: [ITEMS.invoices, ITEMS.payments, ITEMS.deposits, ITEMS.approvals, ITEMS.reports, ITEMS.ask] },
    ],
};

const WORKSPACE_TO_ROLE = {
    management: "OWNER",
    rental_operations: "RENTAL_MANAGER",
    rental_workspace: "RENTAL_OFFICER",
    fleet: "FLEET_MANAGER",
    finance: "FINANCE_OFFICER",
};

export function visibleNav(nav, can) {
    return nav
        .map((group) => ({ ...group, items: group.items.filter((i) => !i.perms || can(...i.perms)) }))
        .filter((group) => group.items.length > 0);
}


export function navForUser({ isPlatformAdmin, roleCodes = [], workspaceKeys = [], can }) {
    if (isPlatformAdmin) return visibleNav(PLATFORM_NAV, can);

    const resolvedRoles = [
        ...roleCodes.filter((c) => ROLE_NAV[c]),
        ...workspaceKeys.map((w) => WORKSPACE_TO_ROLE[w]).filter(Boolean),
    ];
    const uniqueRoles = [...new Set(resolvedRoles)];

    if (uniqueRoles.length === 0) return visibleNav(NAV, can);
    if (uniqueRoles.length === 1) return visibleNav(ROLE_NAV[uniqueRoles[0]], can);


    const seen = new Set();
    const combined = [];
    for (const code of uniqueRoles) {
        for (const group of ROLE_NAV[code]) {
            const items = group.items.filter((i) => (!i.perms || can(...i.perms)) && !seen.has(i.to) && seen.add(i.to));
            if (items.length === 0) continue;
            const existing = combined.find((g) => g.section === group.section);
            if (existing) existing.items.push(...items);
            else combined.push({ ...group, items });
        }
    }
    return combined;
}
