import { api } from "../lib/http.js";

export const dashboard = () => api.get("/dashboard");
export const profitability = (params) => api.get("/reports/profitability", params);
export const alerts = () => api.get("/alerts");

export const askFleet = (query) => api.post("/ai/ask-fleet", { query });
export const smartMessage = (body) => api.post("/ai/smart-message", body);
export const ocrScan = (body) => api.post("/ai/ocr-scan", body);


export const reportCatalogue = () => api.get("/reports/catalogue");
export const runReport = (key, params) => api.get(`/reports/run/${key}`, params);
