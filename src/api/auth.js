import client from "./client.js";


export const registerUser = async (userData) => {
    try {
        const response = await client.post("/auth/register", {
            name: userData.name,
            email: userData.email,
            password: userData.password,
            role: userData.role, // send the selected role
        });
        return response.data;
    } catch (e) {
        const message = e.response?.data?.error || "Registration failed";
        throw new Error(message);
    }
}



export const loginUser = async ({email, password}) => {
    try{
        const response = await client.post("/auth/login",{
            email:email,
            password:password,
        })
        return response.data
    }catch(e){
        const message = e.response?.data?.error || "Login failed";
        throw new Error(message)
    }
}