import { api } from "../lib/http.js";

export const listInvoices = (params) => api.get("/invoices", params);
export const getInvoice = (id) => api.get(`/invoices/${id}`);
export const createInvoice = (body) => api.post("/invoices", body);
export const splitInvoice = (id, body) => api.post(`/invoices/${id}/split`, body);


export const initiatePayment = (body) => api.post("/payments/initiate", body);
export const verifyPayment = (id) => api.get(`/payments/verify/${id}`);
export const listPayments = (params) => api.get("/payments", params);

export const listDeposits = (params) => api.get("/deposits", params);
export const createDeposit = (body) => api.post("/deposits", body);
export const refundDeposit = (id, body) => api.post(`/deposits/${id}/refund`, body);
