import { api } from "../lib/http.js";

export const login = (body) => api.post("/auth/login", body);
export const login2fa = (body) => api.post("/auth/2fa/login", body);
export const setup2fa = () => api.post("/auth/2fa/setup");
export const verify2fa = (body) => api.post("/auth/2fa/verify", body);
export const disable2fa = (body) => api.post("/auth/2fa/disable", body);
export const me = () => api.get("/auth/me");
export const logout = (refresh_token, all_devices = false) =>
    api.post("/auth/logout", { refresh_token, all_devices });
export const changePassword = (body) => api.post("/auth/change-password", body);
export const registerCompany = (body) => api.post("/auth/register-company", body);

export const registerOwner = (body) => api.post("/auth/register", body);
