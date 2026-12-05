export function money(amount, currency = "RWF") {
    const n = Number(amount ?? 0);
    const digits = Number.isInteger(n) || currency === "RWF" ? 0 : 2;
    return `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function number(value, digits = 0) {
    return Number(value ?? 0).toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function pct(value, digits = 0) {
    return `${Number(value ?? 0).toFixed(digits)}%`;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export const fmtDate = (v) => (v ? dateFmt.format(new Date(v)) : "—");
export const fmtDateTime = (v) => (v ? dateTimeFmt.format(new Date(v)) : "—");
export const fmtTime = (v) => (v ? timeFmt.format(new Date(v)) : "—");


export function label(value) {
    if (value === null || value === undefined || value === "") return "—";
    const s = String(value).replace(/_/g, " ").toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
}


export function toLocalInput(date) {
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toDateInput(date) {
    return toLocalInput(date).slice(0, 10);
}


export const toIso = (local) => (local ? new Date(local).toISOString() : null);

export function startOfDay(d = new Date()) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
}

export function addDays(d, n) {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
}

export const isSameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

export function relativeDays(date) {
    const days = Math.round((startOfDay(date) - startOfDay()) / 86400000);
    if (days === 0) return "today";
    if (days === 1) return "tomorrow";
    if (days === -1) return "yesterday";
    return days > 0 ? `in ${days} days` : `${-days} days ago`;
}


export function mask(value) {
    if (!value) return "—";
    const s = String(value);
    return s.length <= 4 ? s : `•••• ${s.slice(-4)}`;
}

export function initials(name = "") {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join("");
}


export function downloadCsv(filename, columns, rows) {
    const escape = (v) => {
        const s = v === null || v === undefined ? "" : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [columns.map((c) => escape(c.header)).join(",")];
    rows.forEach((row) => lines.push(columns.map((c) => escape(c.value(row))).join(",")));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
