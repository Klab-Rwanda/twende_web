import axios from "axios"

const client = await axios.create({
    baseURL:"http://localhost:4000/api"
})

export default client