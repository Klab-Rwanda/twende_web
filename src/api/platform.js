import { api } from "../lib/http.js";

export const pendingCompanies = () => api.get("/platform/companies/pending");
export const approveCompany = (tenantId) => api.post(`/platform/companies/${tenantId}/approve`);
export const resendInvitation = (tenantId) => api.post(`/platform/companies/${tenantId}/resend-invitation`);
export const listTenants = () => api.get("/tenants", { limit: 500 });
export const updateTenant = (tenantId, body) => api.patch(`/tenants/${tenantId}`, body);
