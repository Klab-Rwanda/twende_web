import client from "./client.js";

export const getAllProducts = async () => {
    try {
        const res = await client.get("/products");
        return res.data;
    } catch (e) {
        console.error(e);
        throw e;
    }
};

export const getProductById = async (id) => {
    try {
        const res = await client.get(`/products/${id}`);
        return res.data;
    } catch (e) {
        console.error(e);
        throw e;
    }
};

export const updateProduct = async (id, product) => {
    try {
        const res = await client.put(`/products/${id}`, product);
        return res.data;
    } catch (e) {
        const message = e.response?.data?.message || e.response?.data?.error || e.message || "Failed to update product";
        throw new Error(message);
    }
};

export const deleteProduct = async (id) => {
    try {
        const res = await client.delete(`/products/${id}`);
        return res.data;
    } catch (e) {
        const message = e.response?.data?.message || e.response?.data?.error || e.message || "Failed to delete product";
        throw new Error(message);
    }
};

export const createProduct = async (productData) => {
    try {
        const response = await client.post("/products", productData);
        return response.data;
    } catch (error) {
        const message =
            error.response?.data?.message ||
            (typeof error.response?.data?.error === "string"
                ? error.response?.data?.error
                : error.response?.data?.error?.message) ||
            error.message ||
            "Failed to create product";
        throw new Error(message);
    }
};

export const reduceProductStock = async (id, quantity) => {
    try {
        const response = await client.patch(`/products/${id}/reduce-stock`, { quantity });
        return response.data;
    } catch (error) {
        const message = error.response?.data?.message || error.response?.data?.error || error.message || "Failed to reduce stock";
        throw new Error(message);
    }
};