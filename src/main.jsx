import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import "./styles.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { ThemeProvider } from "./context/ThemeProvider.jsx";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,

            retry: (count, error) => {
                const status = error?.response?.status;
                if (status && status >= 400 && status < 500) return false;
                return count < 1;
            },
        },
    },
});

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <ThemeProvider>
                <AuthProvider>
                    <App />
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            style: {
                                background: "var(--surface-raised)",
                                color: "var(--text)",
                                border: "1px solid var(--border)",
                                borderRadius: "10px",
                                boxShadow: "var(--shadow-md)",
                                fontSize: "14px",
                            },
                            success: { iconTheme: { primary: "var(--success)", secondary: "var(--surface)" } },
                            error: { iconTheme: { primary: "var(--danger)", secondary: "var(--surface)" } },
                        }}
                    />
                </AuthProvider>
            </ThemeProvider>
            {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />}
        </QueryClientProvider>
    </StrictMode>
);
