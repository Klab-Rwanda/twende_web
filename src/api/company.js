import { api } from "../lib/http.js";

const t = (tenantId) => `/tenants/${tenantId}`;

export const getTenant = (tenantId) => api.get(t(tenantId));
export const updateTenant = (tenantId, body) => api.patch(t(tenantId), body);
export const getSubscription = (tenantId) => api.get(`${t(tenantId)}/subscription`);
export const updateSubscription = (tenantId, body) => api.patch(`${t(tenantId)}/subscription`, body);

export const listBranches = (tenantId) => api.get(`${t(tenantId)}/branches`, { limit: 500 });
export const createBranch = (tenantId, body) => api.post(`${t(tenantId)}/branches`, body);
export const updateBranch = (tenantId, id, body) => api.put(`${t(tenantId)}/branches/${id}`, body);
export const deleteBranch = (tenantId, id) => api.del(`${t(tenantId)}/branches/${id}`);

export const listUsers = (tenantId) => api.get(`${t(tenantId)}/users/`, { limit: 500 });
export const createUser = (tenantId, body) => api.post(`${t(tenantId)}/users/`, body);
export const updateUser = (tenantId, id, body) => api.patch(`${t(tenantId)}/users/${id}`, body);
export const getUserRoles = (tenantId, id) => api.get(`${t(tenantId)}/users/${id}/roles/`);
export const addUserRole = (tenantId, id, roleId) => api.post(`${t(tenantId)}/users/${id}/roles/${roleId}`);
export const removeUserRole = (tenantId, id, roleId) => api.del(`${t(tenantId)}/users/${id}/roles/${roleId}`);
export const getUserBranches = (tenantId, id) => api.get(`${t(tenantId)}/users/${id}/branches`);
export const setUserBranches = (tenantId, id, branch_ids) =>
    api.put(`${t(tenantId)}/users/${id}/branches`, { branch_ids });

export const listRoles = (tenantId) => api.get(`${t(tenantId)}/roles/`, { limit: 200 });
export const listPermissions = (tenantId) => api.get(`${t(tenantId)}/permissions/`, { limit: 500 });
export const getRolePermissions = (tenantId, roleId) => api.get(`${t(tenantId)}/roles/${roleId}/permissions/`);
export const grantPermission = (tenantId, roleId, permId) =>
    api.post(`${t(tenantId)}/roles/${roleId}/permissions/${permId}`);
export const revokePermission = (tenantId, roleId, permId) =>
    api.del(`${t(tenantId)}/roles/${roleId}/permissions/${permId}`);


export const getPolicies = (tenantId) => api.get(`${t(tenantId)}/policies`);
