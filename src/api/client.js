import axios from "axios";

const client = axios.create({
    baseURL: "http://localhost:4000/api"|| "https://ecommerce-api-bszs.onrender.com/api",
});

client.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});


client.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const hadToken = localStorage.getItem("token");
            if (hadToken) {
                localStorage.removeItem("token");

                const publicPaths = ["/", "/about", "/products", "/login", "/register", "/cart"];
                const isPublic =
                    publicPaths.includes(window.location.pathname) ||
                    window.location.pathname.startsWith("/products/");

                if (!isPublic) {
                    window.location.href = "/login";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default client;