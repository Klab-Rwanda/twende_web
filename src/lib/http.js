import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "https://twende-bn.onrender.com").replace(/\/$/, "");

const ACCESS_KEY = "twende.access";
const REFRESH_KEY = "twende.refresh";

export const tokens = {
    get access() {
        return localStorage.getItem(ACCESS_KEY);
    },
    get refresh() {
        return localStorage.getItem(REFRESH_KEY);
    },
    save({ access_token, refresh_token }) {
        localStorage.setItem(ACCESS_KEY, access_token);
        localStorage.setItem(REFRESH_KEY, refresh_token);
    },
    clear() {
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
    },
};

const http = axios.create({ baseURL: API_URL, timeout: 30000 });

http.interceptors.request.use((config) => {
    const token = tokens.access;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});


const sessionEndListeners = new Set();
export const onSessionEnd = (fn) => {
    sessionEndListeners.add(fn);
    return () => sessionEndListeners.delete(fn);
};


let refreshing = null;

async function refreshTokens() {
    const refresh_token = tokens.refresh;
    if (!refresh_token) throw new Error("No refresh token");
    const { data } = await axios.post(`${API_URL}/auth/refresh`, { refresh_token });
    tokens.save(data);
    return data;
}

http.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config;
        const status = error.response?.status;
        const isAuthCall = original?.url?.startsWith("/auth/login") || original?.url?.startsWith("/auth/refresh");

        if (status === 401 && original && !original._retried && !isAuthCall && tokens.refresh) {
            original._retried = true;
            try {
                refreshing = refreshing || refreshTokens().finally(() => (refreshing = null));
                await refreshing;
                original.headers.Authorization = `Bearer ${tokens.access}`;
                return http(original);
            } catch {
                tokens.clear();
                sessionEndListeners.forEach((fn) => fn());
            }
        }
        return Promise.reject(error);
    }
);


export function apiError(error, fallback = "Something went wrong. Please try again.") {
    if (!error) return fallback;
    if (!error.response) {
        if (error.code === "ECONNABORTED") return "The server took too long to answer. Check your connection.";
        if (error.message === "Network Error") return "Cannot reach the Twende server. Check your connection.";
        return error.message || fallback;
    }
    const detail = error.response.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length) {
        return detail
            .map((d) => {
                const field = Array.isArray(d.loc) ? d.loc.filter((p) => p !== "body").join(".") : "";
                return field ? `${field}: ${d.msg}` : d.msg;
            })
            .join(" · ");
    }
    if (error.response.status === 403) return "You don't have permission to do this.";
    if (error.response.status === 404) return "Not found.";
    return fallback;
}

const unwrap = (promise) => promise.then((r) => r.data);

export const api = {
    get: (url, params) => unwrap(http.get(url, { params: clean(params) })),
    post: (url, body, config) => unwrap(http.post(url, body, config)),
    put: (url, body) => unwrap(http.put(url, body)),
    patch: (url, body) => unwrap(http.patch(url, body)),
    del: (url) => unwrap(http.delete(url)),
};


function clean(params) {
    if (!params) return undefined;
    return Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    );
}

export default http;


export async function openFile(url, filename, params) {
    const response = await http.get(url, { params: clean(params), responseType: "blob" });
    const blobUrl = URL.createObjectURL(response.data);
    const isPdf = (response.headers["content-type"] || "").includes("pdf");
    if (isPdf) {
        const win = window.open(blobUrl, "_blank", "noopener");
        if (!win) saveBlob(blobUrl, filename);
    } else {
        saveBlob(blobUrl, filename);
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

function saveBlob(blobUrl, filename) {
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    a.click();
}
