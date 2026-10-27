import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { Link, useNavigate } from "react-router-dom";
import { FaUser, FaEnvelope, FaShieldAlt, FaShoppingCart, FaPlusCircle, FaSignOutAlt } from "react-icons/fa";
import Button from "../components/Button.jsx";
import toast from "react-hot-toast";

export const Profile = () => {
    const { user, logout } = useAuth();
    const { cartCount, cartTotal } = useCart();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        toast.success("Logged out successfully");
        navigate("/login");
    };

    const roleBadgeColor =
        user?.role === "Admin"
            ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
            : user?.role === "Seller"
            ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
            : "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";

    return (
        <div className="min-h-screen bg-zinc-950 text-white p-6 md:p-12">
            <div className="max-w-2xl mx-auto flex flex-col gap-8">
                <div>
                    <h1 className="text-3xl font-black tracking-tight">User Profile</h1>
                    <p className="text-zinc-400 text-sm mt-1">Manage your account information and preferences</p>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 flex flex-col gap-6 shadow-xl">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 text-red-500 flex items-center justify-center text-2xl font-bold">
                            {user?.name ? user.name[0].toUpperCase() : <FaUser />}
                        </div>
                        <div className="flex flex-col gap-1">
                            <h2 className="text-xl font-bold">{user?.name || "User"}</h2>
                            <span className={`text-xs px-2.5 py-0.5 rounded-full border w-fit font-medium ${roleBadgeColor}`}>
                                {user?.role || "Customer"}
                            </span>
                        </div>
                    </div>

                    <div className="border-t border-zinc-800" />

                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3 text-sm">
                            <FaEnvelope className="text-zinc-500 text-base shrink-0" />
                            <div className="flex flex-col">
                                <span className="text-xs text-zinc-500 font-medium">Email Address</span>
                                <span className="text-zinc-200">{user?.email || "Not provided"}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 text-sm">
                            <FaShieldAlt className="text-zinc-500 text-base shrink-0" />
                            <div className="flex flex-col">
                                <span className="text-xs text-zinc-500 font-medium">Account Role</span>
                                <span className="text-zinc-200">{user?.role || "Customer"}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 flex flex-col gap-4 shadow-xl">
                    <h3 className="text-lg font-bold">Account Overview</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                        <div className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl p-4 flex flex-col justify-between">
                            <div>
                                <span className="text-xs text-zinc-400">Shopping Cart</span>
                                <p className="text-xl font-bold mt-1">{cartCount} items</p>
                                <p className="text-xs text-zinc-500 mt-0.5">Total: RWF {cartTotal.toLocaleString()}</p>
                            </div>
                            <Link
                                to="/cart"
                                className="mt-4 text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
                            >
                                <FaShoppingCart className="text-xs" /> View Cart &rarr;
                            </Link>
                        </div>

                        {(user?.role === "Seller" || user?.role === "Admin") && (
                            <div className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl p-4 flex flex-col justify-between">
                                <div>
                                    <span className="text-xs text-zinc-400">Seller Dashboard</span>
                                    <p className="text-xl font-bold mt-1">Products Management</p>
                                    <p className="text-xs text-zinc-500 mt-0.5">You have seller publishing privileges</p>
                                </div>
                                <Link
                                    to="/create-products"
                                    className="mt-4 text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
                                >
                                    <FaPlusCircle className="text-xs" /> Create Product &rarr;
                                </Link>
                            </div>
                        )}

                        {user?.role === "Admin" && (
                            <div className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl p-4 flex flex-col justify-between">
                                <div>
                                    <span className="text-xs text-zinc-400">Admin Dashboard</span>
                                    <p className="text-xl font-bold mt-1">Category Management</p>
                                    <p className="text-xs text-zinc-500 mt-0.5">Manage store product categories</p>
                                </div>

                                <Link
                                    to="/create-category"
                                    className="mt-4 text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
                                >
                                    <FaPlusCircle className="text-xs" /> Create Category &rarr;
                                </Link>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-zinc-800 flex justify-between items-center">
                        <button
                            onClick={handleLogout}
                            className="text-sm text-red-400 hover:text-red-300 transition flex items-center gap-2 font-medium cursor-pointer"
                        >
                            <FaSignOutAlt /> Sign Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default Profile;
