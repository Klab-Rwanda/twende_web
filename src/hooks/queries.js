import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { apiError } from "../lib/http.js";
import * as company from "../api/company.js";
import * as fleet from "../api/fleet.js";
import * as rates from "../api/rates.js";
import * as customers from "../api/customers.js";
import * as ops from "../api/operations.js";
import * as finance from "../api/finance.js";
import * as insight from "../api/insight.js";
import * as platform from "../api/platform.js";


function useTenantQuery(key, fn, { enabled = true, ...options } = {}) {
    const { tenantId } = useAuth();
    return useQuery({
        queryKey: [...key, tenantId],
        queryFn: () => fn(tenantId),
        enabled: !!tenantId && enabled,
        ...options,
    });
}


export const useTenant = (o) => useTenantQuery(["tenant"], company.getTenant, o);
export const useBranches = (o) => useTenantQuery(["branches"], company.listBranches, o);
export const useUsers = (o) => useTenantQuery(["users"], company.listUsers, o);
export const useRoles = (o) => useTenantQuery(["roles"], company.listRoles, o);
export const usePermissionCatalog = (o) => useTenantQuery(["permissions"], company.listPermissions, o);


export const useCategories = (o) => useTenantQuery(["categories"], fleet.listCategories, o);
export const useVehicles = (params = {}, o) =>
    useTenantQuery(["vehicles", params], (t) => fleet.listVehicles(t, params), o);
export const useVehicle = (id, o) =>
    useTenantQuery(["vehicle", id], (t) => fleet.getVehicle(t, id), { enabled: !!id, ...o });
export const useVehicleDocuments = (id, o) =>
    useTenantQuery(["documents", id], (t) => fleet.listDocuments(t, id), { enabled: !!id, ...o });
export const useExpiringDocuments = (days = 30, o) =>
    useTenantQuery(["expiring-documents", days], (t) => fleet.expiringDocuments(t, days), o);
export const useRatePlans = (params = {}, o) =>
    useTenantQuery(["rate-plans", params], (t) => rates.listRatePlans(t, params), o);


export const useCustomers = (params = {}, o) =>
    useTenantQuery(["customers", params], (t) => customers.listCustomers(t, params), o);
export const useCustomer = (id, o) =>
    useTenantQuery(["customer", id], (t) => customers.getCustomer(t, id), { enabled: !!id, ...o });
export const useCustomerDrivers = (id, o) =>
    useTenantQuery(["customer-drivers", id], (t) => customers.listCustomerDrivers(t, id), { enabled: !!id, ...o });
export const useCustomerStatement = (id, o) =>
    useTenantQuery(["statement", id], () => customers.customerStatement(id), { enabled: !!id, ...o });


export const useBookings = (params = {}, o) => useTenantQuery(["bookings", params], () => ops.listBookings(params), o);
export const useBooking = (id, o) => useTenantQuery(["booking", id], () => ops.getBooking(id), { enabled: !!id, ...o });
export const useContracts = (params = {}, o) =>
    useTenantQuery(["contracts", params], () => ops.listContracts(params), o);
export const useContract = (id, o) =>
    useTenantQuery(["contract", id], () => ops.getContract(id), { enabled: !!id, ...o });
export const useActiveRentals = (o) => useTenantQuery(["rentals-active"], ops.activeRentals, o);
export const useWorkOrders = (params = {}, o) =>
    useTenantQuery(["work-orders", params], () => ops.listWorkOrders(params), o);
export const useDrivers = (params = {}, o) => useTenantQuery(["drivers", params], () => ops.listDrivers(params), o);
export const useTrips = (params = {}, o) => useTenantQuery(["trips", params], () => ops.listTrips(params), o);
export const useTrip = (id, o) => useTenantQuery(["trip", id], () => ops.getTrip(id), { enabled: !!id, ...o });
export const useDamages = (params = {}, o) => useTenantQuery(["damages", params], () => ops.listDamages(params), o);
export const useIncidents = (params = {}, o) =>
    useTenantQuery(["incidents", params], () => ops.listIncidents(params), o);
export const useInsurancePolicies = (params = {}, o) =>
    useTenantQuery(["insurance-policies", params], () => ops.listInsurancePolicies(params), o);
export const useInsuranceClaims = (params = {}, o) =>
    useTenantQuery(["insurance-claims", params], () => ops.listInsuranceClaims(params), o);
export const usePendingApprovals = (o) => useTenantQuery(["approvals"], ops.pendingApprovals, o);


export const useInvoices = (params = {}, o) =>
    useTenantQuery(["invoices", params], () => finance.listInvoices(params), o);
export const useInvoice = (id, o) => useTenantQuery(["invoice", id], () => finance.getInvoice(id), { enabled: !!id, ...o });
export const usePayments = (params = {}, o) =>
    useTenantQuery(["payments", params], () => finance.listPayments(params), o);
export const useDeposits = (params = {}, o) =>
    useTenantQuery(["deposits", params], () => finance.listDeposits(params), o);


export const useDashboard = (o) => useTenantQuery(["dashboard"], insight.dashboard, o);
export const useAlerts = (o) => useTenantQuery(["alerts"], insight.alerts, { refetchInterval: 120000, ...o });
export const useProfitability = (params, o) =>
    useTenantQuery(["profitability", params], () => insight.profitability(params), o);


export const usePendingCompanies = (o) => useTenantQuery(["pending-companies"], platform.pendingCompanies, o);
export const useAllTenants = (o) => useTenantQuery(["all-tenants"], platform.listTenants, o);


export function useLookup(list) {
    return useMemo(() => new Map((list ?? []).map((item) => [item.id, item])), [list]);
}


export function useApiMutation(fn, { success, invalidate = [], onSuccess, errorToast = true } = {}) {
    const queryClient = useQueryClient();
    const { tenantId } = useAuth();
    return useMutation({
        mutationFn: (vars) => fn(vars, tenantId),
        onSuccess: (data, vars) => {
            invalidate.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
            if (success) toast.success(typeof success === "function" ? success(data, vars) : success);
            onSuccess?.(data, vars);
        },
        onError: (error) => {
            if (errorToast) toast.error(apiError(error));
        },
    });
}


export const usePriceRules = (o) => useTenantQuery(["price-rules"], rates.listPriceRules, o);
export const useCommunications = (params, o) =>
    useTenantQuery(["communications", params], () => ops.listCommunications(params), o);
export const useServiceSchedules = (params = {}, o) =>
    useTenantQuery(["service-schedules", params], () => ops.listServiceSchedules(params), o);
export const useTransfers = (params = {}, o) => useTenantQuery(["transfers", params], () => ops.listTransfers(params), o);
export const useDuplicateCandidates = (o) => useTenantQuery(["customer-duplicates"], customers.duplicateCandidates, o);
export const useReportCatalogue = (o) => useTenantQuery(["report-catalogue"], insight.reportCatalogue, o);
export const useReport = (key, params, o) =>
    useTenantQuery(["report", key, params], () => insight.runReport(key, params), { enabled: !!key, ...o });
