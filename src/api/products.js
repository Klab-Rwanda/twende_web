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

export const createProduct = async(product)=>{
    try{
        const res = await client.post(`/products`,product)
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