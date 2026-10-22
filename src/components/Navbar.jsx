import { useState } from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import { FaSearch, FaShoppingCart, FaUser } from "react-icons/fa";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import Button from "./Button.jsx";
import toast from "react-hot-toast";

const Navbar = () => {
    const { user, logout } = useAuth();
    const { cartCount } = useCart();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");

    const handleLogout = () => {
        logout();
        toast.success("Logged out successfully");
        navigate("/login");
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        if (trimmed) {
            navigate(`/products?search=${encodeURIComponent(trimmed)}`);
        } else {
            navigate("/products");
        }
    };

    return (
        <nav className="flex justify-between items-center bg-white px-4 py-2.5 shadow-xs sticky top-0 z-40">
            <div className="flex gap-6 items-center">
                <Link to="/">
                    <h2 className="text-2xl text-zinc-950 font-black tracking-tight">
                        EASY <span className="text-red-500">SHOP</span>
                    </h2>
                </Link>
                <ul className="hidden md:flex gap-5 text-sm font-medium text-zinc-600">
                    <li className="hover:text-red-500 transition">
                        <NavLink to="/" className={({ isActive }) => (isActive ? "text-red-500 font-bold" : "")}>
                            Home
                        </NavLink>
                    </li>
                    <li className="hover:text-red-500 transition">
                        <NavLink to="/about" className={({ isActive }) => (isActive ? "text-red-500 font-bold" : "")}>
                            About us
                        </NavLink>
                    </li>
                    <li className="hover:text-red-500 transition">
                        <NavLink to="/products" className={({ isActive }) => (isActive ? "text-red-500 font-bold" : "")}>
                            Products
                        </NavLink>
                    </li>

                    {user && (user.role === "Seller" || user.role === "Admin") && (
                        <li className="hover:text-red-500 transition">
                            <NavLink
                                to="/create-products"
                                className={({ isActive }) =>
                                    `text-red-600 font-semibold flex items-center gap-1 ${
                                        isActive ? "underline" : ""
                                    }`
                                }
                            >
                                + New Product
                            </NavLink>
                        </li>
                    )}

                    {user && user.role === "Admin" && (
                        <li className="hover:text-red-500 transition">
                            <NavLink
                                to="/create-category"
                                className={({ isActive }) =>
                                    `text-red-600 font-semibold flex items-center gap-1 ${
                                        isActive ? "underline" : ""
                                    }`
                                }
                            >
                                + New Category
                            </NavLink>
                        </li>
                    )}
                </ul>
            </div>

            <form onSubmit={handleSearchSubmit} className="relative flex items-center max-w-xs w-full mx-2 sm:mx-4">
                <button
                    type="submit"
                    aria-label="Search"
                    className="absolute left-3 text-zinc-400 hover:text-red-500 transition cursor-pointer"
                >
                    <FaSearch className="text-xs" />
                </button>
                <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products..."
                    className="w-full text-xs sm:text-sm bg-zinc-100 border border-zinc-200 pl-9 pr-3 py-1.5 rounded-full outline-none focus:border-red-500 focus:bg-white transition"
                />
            </form>

            <div className="flex items-center gap-3">
                <Link
                    to="/cart"
                    className="relative p-2 text-zinc-700 hover:text-red-500 transition"
                    title="View Cart"
                >
                    <FaShoppingCart className="text-lg" />
                    {cartCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                            {cartCount}
                        </span>
                    )}
                </Link>

                {user ? (
                    <div className="flex items-center gap-2">
                        <Link
                            to="/profile"
                            className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-semibold text-zinc-800 transition"
                            title="My Profile"
                        >
                            <FaUser className="text-zinc-500 text-xs" />
                            <span className="hidden sm:inline">{user.name}</span>
                        </Link>
                        <Button buttonText="Logout" onClick={handleLogout} />
                    </div>
                ) : (
                    <Link to="/login">
                        <Button buttonText="Login" />
                    </Link>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
