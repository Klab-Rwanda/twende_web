import axios from "axios"

const client = await axios.create({
    baseURL:"http://localhost:4000/api"
})


client.interceptors.request.use((config)=>{
    const token = localStorage.getItem("token")
    if(token){
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})
export default client