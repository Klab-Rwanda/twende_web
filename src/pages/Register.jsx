import Button from "../components/Button.jsx";
import {Link} from "react-router-dom";
import {useState} from "react";

export const Register = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [error, setError] = useState("");

    const handleLogin = () =>{

    }




    return (
        <div className="h-screen bg-zinc-950 text-white flex items-center justify-center ">
            <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md p-8 rounded-2xl shadow-xl">

                <div className="text-center mb-8">
                    <p className="text-zinc-400 text-sm mt-1">
                        Sign Up to get an account
                    </p>
                </div>


                <form className="flex flex-col gap-5">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Email address
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e)=>{setEmail(e.target.value)}}
                            placeholder="blaise@klab.com"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Password
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e)=>{setPassword(e.target.value)}}
                            placeholder="*********"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Retype Password
                        </label>
                        <input
                            type="password"
                            value={passwordConfirm}
                            onChange={(e)=>{setPasswordConfirm(e.target.value)}}
                            placeholder="*********"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                    </div>

                    <div className="mt-2">
                        <Button onClick={handleLogin} buttonText="Login" type="submit"/>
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
    )
}