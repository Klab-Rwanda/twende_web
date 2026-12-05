import { api } from "../lib/http.js";

const t = (tenantId) => `/tenants/${tenantId}`;

export const listCustomers = (tenantId, params) => api.get(`${t(tenantId)}/customers`, { limit: 1000, ...params });
export const getCustomer = (tenantId, id) => api.get(`${t(tenantId)}/customers/${id}`);
export const createCustomer = (tenantId, body) => api.post(`${t(tenantId)}/customers`, body);
export const updateCustomer = (tenantId, id, body) => api.put(`${t(tenantId)}/customers/${id}`, body);
export const setRiskStatus = (tenantId, id, body) => api.patch(`${t(tenantId)}/customers/${id}/risk-status`, body);
export const listCustomerDrivers = (tenantId, id) => api.get(`${t(tenantId)}/customers/${id}/drivers`);
export const addCustomerDriver = (tenantId, id, body) => api.post(`${t(tenantId)}/customers/${id}/drivers`, body);
export const customerStatement = (customerId) => api.get(`/invoices/customer/${customerId}/statement`);


export const duplicateCandidates = (tenantId) => api.get(`${t(tenantId)}/customers/duplicates/candidates`);
export const mergeCustomer = (tenantId, id, duplicateId) => api.post(`${t(tenantId)}/customers/${id}/merge`, { duplicate_id: duplicateId });
export const exportCustomer = (tenantId, id) => api.get(`${t(tenantId)}/customers/${id}/export`);
export const anonymiseCustomer = (tenantId, id) => api.post(`${t(tenantId)}/customers/${id}/anonymise`);
