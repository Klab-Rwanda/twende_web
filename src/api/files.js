import { api } from "../lib/http.js";


export async function uploadFile(file, filename = "upload.jpg") {
    const form = new FormData();
    form.append("file", file, file.name || filename);
    const data = await api.post("/files", form);
    return data.url;
}
