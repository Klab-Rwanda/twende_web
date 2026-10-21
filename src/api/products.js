import client from "./client.js";


export const getAllProducts = async ()=>{
    try{
        const res = await client.get('/products')
        return res.data
    }catch(e){
        console.error(e)
        throw e
    }
}

export const getProductById  = async (id) => {
    try{
        const res = await client.get(`/products/${id}`)
        return res.data
    }catch(e){
        console.error(e)
        throw e
    }
}


export const updateProduct = async(id,product)=>{
    try{
        const res = await client.patch(`/products/${id}`,product)
        return res.data
    }catch(e){
        console.error(e)
        throw e
    }
}

export const deleteProduct = async(id)=>{
    try{
        const res = await client.delete(`/products/${id}`)
        return res.data
    }catch(e){
        console.error(e)
        throw e
    }
}


export const createProduct = async (productData) => {
    try {
        const response = await client.post("/products", productData);
        return response.data;
    } catch (error) {
        const message =
            error.response?.data?.error || error.message || "Failed to create product";
        throw new Error(message);
    }
};