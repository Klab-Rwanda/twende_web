import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registrationSchema } from "../validations/authValidations.js";
import { useRegister } from "../hooks/useAuthMutations.js";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/Button.jsx";
import { FaCheckCircle } from "react-icons/fa";

export const Register = () => {
    const { user } = useAuth();
    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(registrationSchema),
        defaultValues: {
            role: "Customer",
        },
    });

    if (user) {
        return <Navigate to="/" replace />;
    }

    const selectedRole = watch("role");
    const { mutate: registerUser, isPending, error: serverError } = useRegister();

    const onSubmit = (data) => {
        registerUser(data);
    };

    return (
        <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center py-10 px-4">
            <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md p-8 rounded-2xl shadow-xl">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold text-white">Create an Account</h1>
                    <p className="text-zinc-400 text-sm mt-1">Join EASY SHOP today</p>
                </div>

                {serverError && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                        {serverError.message}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-300">
                            Select Account Type <span className="text-red-500">*</span>
                        </label>

                        <input type="hidden" {...register("role")} />

                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setValue("role", "Customer", { shouldValidate: true })}
                                className={`relative flex flex-col items-center gap-1.5 p-3.5 rounded-xl border-2 transition cursor-pointer text-center
                                    ${selectedRole === "Customer"
                                        ? "border-red-500 bg-red-500/10 text-white shadow-md shadow-red-500/10"
                                        : "border-zinc-800 bg-zinc-800/40 text-zinc-400 hover:border-zinc-700"
                                    }`}
                            >
                                {selectedRole === "Customer" && (
                                    <FaCheckCircle className="absolute top-2 right-2 text-red-500 text-xs" />
                                )}
                                <span className="text-2xl">🛍️</span>
                                <span className="text-sm font-bold text-white">Customer</span>
                                <span className="text-[11px] text-zinc-400 leading-tight">
                                    I want to buy products
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setValue("role", "Seller", { shouldValidate: true })}
                                className={`relative flex flex-col items-center gap-1.5 p-3.5 rounded-xl border-2 transition cursor-pointer text-center
                                    ${selectedRole === "Seller"
                                        ? "border-red-500 bg-red-500/10 text-white shadow-md shadow-red-500/10"
                                        : "border-zinc-800 bg-zinc-800/40 text-zinc-400 hover:border-zinc-700"
                                    }`}
                            >
                                {selectedRole === "Seller" && (
                                    <FaCheckCircle className="absolute top-2 right-2 text-red-500 text-xs" />
                                )}
                                <span className="text-2xl">🏪</span>
                                <span className="text-sm font-bold text-white">Seller</span>
                                <span className="text-[11px] text-zinc-400 leading-tight">
                                    I want to sell products
                                </span>
                            </button>
                        </div>

                        {errors.role && (
                            <span className="text-red-400 text-xs">{errors.role.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Full Name</label>
                        <input
                            type="text"
                            {...register("name")}
                            placeholder="John Doe"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.name && (
                            <span className="text-red-400 text-xs">{errors.name.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Email address</label>
                        <input
                            type="email"
                            {...register("email")}
                            placeholder="you@example.com"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.email && (
                            <span className="text-red-400 text-xs">{errors.email.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Password</label>
                        <input
                            type="password"
                            {...register("password")}
                            placeholder="Min. 8 characters"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.password && (
                            <span className="text-red-400 text-xs">{errors.password.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Confirm Password</label>
                        <input
                            type="password"
                            {...register("passwordConfirm")}
                            placeholder="Repeat your password"
                            className="bg-zinc-800/80 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition"
                        />
                        {errors.passwordConfirm && (
                            <span className="text-red-400 text-xs">{errors.passwordConfirm.message}</span>
                        )}
                    </div>

                    <div className="mt-2">
                        <Button
                            buttonText={isPending ? "Creating account..." : "Create Account"}
                            type="submit"
                            disabled={isPending || isSubmitting}
                        />
                    </div>
                </form>

                <p className="text-center text-zinc-500 text-xs mt-6">
                    Already have an account?{" "}
                    <span className="text-red-500 hover:underline cursor-pointer">
                        <Link to="/login">Sign in</Link>
                    </span>
                </p>
            </div>
        </div>
    );
};