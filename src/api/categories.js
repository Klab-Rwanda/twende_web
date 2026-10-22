import client from "./client.js";

export const getAllCategories = async () => {
    try {
        const res = await client.get("/categories");
        return res.data;
    } catch (e) {
        const message = e.response?.data?.message || (typeof e.response?.data?.error === "string" ? e.response?.data?.error : e.response?.data?.error?.message) || e.message || "Failed to fetch categories";
        throw new Error(message);
    }
};

export const createCategory = async (categoryData) => {
    try {
        const res = await client.post("/categories", categoryData);
        return res.data;
    } catch (e) {
        const message =
            e.response?.data?.message ||
            (typeof e.response?.data?.error === "string"
                ? e.response?.data?.error
                : e.response?.data?.error?.message) ||
            e.message ||
            "Failed to create category";
        throw new Error(message);
    }
};
