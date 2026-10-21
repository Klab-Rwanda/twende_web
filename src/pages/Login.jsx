import Button from "../components/Button.jsx";
import {Link, useNavigate} from "react-router-dom";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {loginSchema} from "../validations/authValidations.js";
import {loginUser} from "../api/auth.js";
import {useState} from "react";

export const Login = () => {
    const {register,handleSubmit,watch, formState:{
        isSubmitting,errors
    }} = useForm({
        resolver:zodResolver(loginSchema)
    })

    const[serverError, setServerError] = useState("");

    const navigate = useNavigate();



    const login = async ({email,password})=>{
        try{
            const response = await loginUser({email:email,password:password})
            const token = response.token || response.data?.token

            if(token){
                localStorage.setItem("token",token)
                navigate("/")
            }else{
                setServerError("No token received from server")
            }

        }catch(e){
            setServerError(e.message);
        }
    }
    return (
        <div className="bg-zinc-950 text-white min-h-screen flex items-center justify-center px-4">
            <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md p-8 rounded-2xl shadow-xl">

                <div className="text-center mb-8">
                    <p className="text-zinc-400 text-sm mt-1">
                        Sign in to your account
                    </p>
                </div>


                {serverError && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                        {serverError}
                    </div>
                )}

                <form className="flex flex-col gap-5" onSubmit={handleSubmit(login)}>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Email address
                        </label>
                        <input
                            type="email"
                            {...register("email",{required:"Email is required"})}
                            placeholder="name@example.com"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.email?<span className="text-red-400 text-xs">{errors.email.message}</span>:""}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Password
                        </label>
                        <input
                            type="password"
                            placeholder="*********"
                            {...register("password",{required:"passwords is needed",})}
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.email?<span className="text-red-400 text-xs">{errors.email.message}</span>:""}
                    </div>

                    <div className="mt-2">
                        <Button buttonText="Login" type="submit" />
                    </div>
                </form>


                <p className="text-center text-zinc-500 text-xs mt-6">
                    Don't have an account?{" "}
                    <span className="text-red-500 hover:underline cursor-pointer">
                        <Link to="/register">Sign up</Link>
                    </span>
                </p>
            </div>
        </div>
    );
};