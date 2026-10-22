import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = ({ children, allowedRoles = [], redirectIfAuth = false }) => {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
                <p className="text-zinc-400">Loading...</p>
            </div>
        );
    }

    if (redirectIfAuth && user) {
        return <Navigate to="/" replace />;
    }

    if (!redirectIfAuth && !user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        return (
            <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4">
                <p className="text-4xl font-bold text-red-500">403</p>
                <p className="text-zinc-300">You are not authorized to access this page.</p>
                <p className="text-zinc-500 text-sm">
                    Your role: <span className="text-zinc-300 font-medium">{user.role}</span>
                </p>
                <a href="/" className="text-red-500 hover:underline text-sm mt-2">
                    Go back home
                </a>
            </div>
        );
    }

    return children;
};

export default ProtectedRoute;
