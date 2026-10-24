import { useMutation } from "@tanstack/react-query";
import { loginUser, registerUser } from "../api/auth.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";


export const useLogin = () => {
    const { login } = useAuth();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: loginUser,
        onSuccess: (data) => {
            const token = data.token || data.data?.token;
            if (token) {
                login(token);
                toast.success("Welcome back!");
                navigate("/");
            }
        },
        onError: (err) => {
            toast.error(err.message || "Login failed");
        },
    });
};

export const useRegister = () => {
    const navigate = useNavigate();

    return useMutation({
        mutationFn: registerUser,
        onSuccess: () => {
            toast.success("Account created! Please log in.");
            navigate("/login");
        },
        onError: (err) => {
            toast.error(err.message || "Registration failed");
        },
    });
};
