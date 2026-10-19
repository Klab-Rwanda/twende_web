import client from "./client.js";


export const registerUser = async (userData) => {
    try{
        const response = await client.post("/auth.register",{

        })
        return response.data
    }catch(e){
        const message = e.response.data.message.error || "resgistration failed";
        throw new Error(e)
    }
}
