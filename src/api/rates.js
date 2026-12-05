import { api } from "../lib/http.js";

const t = (tenantId) => `/tenants/${tenantId}`;

export const listRatePlans = (tenantId, params) => api.get(`${t(tenantId)}/rate-plans`, params);
export const createRatePlan = (tenantId, body) => api.post(`${t(tenantId)}/rate-plans`, body);
export const updateRatePlan = (tenantId, id, body) => api.put(`${t(tenantId)}/rate-plans/${id}`, body);
export const calculateQuote = (tenantId, body) => api.post(`${t(tenantId)}/pricing/calculate-quote`, body);


export const listPriceRules = () => api.get("/price-rules");
export const createPriceRule = (body) => api.post("/price-rules", body);
export const updatePriceRule = (id, body) => api.put(`/price-rules/${id}`, body);
export const deletePriceRule = (id) => api.del(`/price-rules/${id}`);
