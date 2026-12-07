import { useCallback, useEffect, useState } from "react";
import { ThemeContext } from "./ThemeContext.jsx";

function applyThemeMeta(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "dark" ? "#091525" : "#0E1E33");
}

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme") || "light");

    useEffect(() => {
        applyThemeMeta(theme);
    }, [theme]);

    useEffect(() => {
        const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
        if (!mq) return undefined;
        const onChange = (e) => {
            try {
                if (localStorage.getItem("twende.theme")) return;
            } catch {
                // Ignore storage restriction
            }
            setTheme(e.matches ? "dark" : "light");
        };
        mq.addEventListener?.("change", onChange);
        return () => mq.removeEventListener?.("change", onChange);
    }, []);

    const toggle = useCallback(() => {
        setTheme((current) => {
            const next = current === "dark" ? "light" : "dark";
            applyThemeMeta(next);
            try {
                localStorage.setItem("twende.theme", next);
            } catch {
                // Ignore storage restriction
            }
            return next;
        });
    }, []);

    return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}
