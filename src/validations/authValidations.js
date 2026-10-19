import { z as zod } from "zod"

export const registrationSchema = zod.object({
    name:zod.string().min(2,"Name must be over 2 characters"),
    email:zod.string().email("Email address must be a valid email address"),
    password:zod.string().min(8,"Password must be at least 8 characters"),
    passwordConfirm:zod.string().min(1,"confirm password")
}).refine((data)=>data.password===data.passwordConfirm,{
    message:"Passwords do not match",
    path:["passwordConfirm"]
})

export const loginSchema = zod.object({
    email:zod.string().min(1,"email is needed"),
    password:zod.string().min(1,"password is needed"),
})