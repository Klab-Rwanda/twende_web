import { api } from "../lib/http.js";

const t = (tenantId) => `/tenants/${tenantId}`;

export const listCategories = (tenantId) => api.get(`${t(tenantId)}/vehicle-categories`, { limit: 500 });
export const createCategory = (tenantId, body) => api.post(`${t(tenantId)}/vehicle-categories`, body);
export const updateCategory = (tenantId, id, body) => api.put(`${t(tenantId)}/vehicle-categories/${id}`, body);
export const deleteCategory = (tenantId, id) => api.del(`${t(tenantId)}/vehicle-categories/${id}`);

export const listVehicles = (tenantId, params) => api.get(`${t(tenantId)}/vehicles`, { limit: 1000, ...params });
export const getVehicle = (tenantId, id) => api.get(`${t(tenantId)}/vehicles/${id}`);
export const createVehicle = (tenantId, body) => api.post(`${t(tenantId)}/vehicles`, body);
export const importVehicles = (tenantId, csv_text) => api.post(`${t(tenantId)}/vehicles/import`, { csv_text });
export const updateVehicle = (tenantId, id, body) => api.put(`${t(tenantId)}/vehicles/${id}`, body);
export const overrideStatus = (tenantId, id, body) => api.patch(`${t(tenantId)}/vehicles/${id}/override-status`, body);

export const listDocuments = (tenantId, vehicleId) => api.get(`${t(tenantId)}/vehicles/${vehicleId}/documents`);
export const createDocument = (tenantId, vehicleId, body) =>
    api.post(`${t(tenantId)}/vehicles/${vehicleId}/documents`, body);
export const updateDocument = (tenantId, id, body) => api.put(`${t(tenantId)}/vehicle-documents/${id}`, body);
export const deleteDocument = (tenantId, id) => api.del(`${t(tenantId)}/vehicle-documents/${id}`);
export const expiringDocuments = (tenantId, days_ahead = 30) =>
    api.get(`${t(tenantId)}/vehicle-documents/expiring-alerts`, { days_ahead });
