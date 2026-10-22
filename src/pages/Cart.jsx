import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useReduceStock } from "../hooks/useProducts.js";
import { FaTrash, FaPlus, FaMinus, FaShoppingBag, FaArrowLeft } from "react-icons/fa";
import Button from "../components/Button.jsx";
import toast from "react-hot-toast";

export const Cart = () => {
    const { cartItems, cartCount, cartTotal, addToCart, decreaseQuantity, removeFromCart, clearCart } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const { mutateAsync: reduceStock } = useReduceStock();
    const [isPurchasing, setIsPurchasing] = useState(false);

    const handleCheckout = async () => {
        if (!user) {
            toast.error("Please login to complete your purchase");
            navigate("/login");
            return;
        }

        if (cartItems.length === 0) {
            return;
        }

        setIsPurchasing(true);
        try {
            for (const item of cartItems) {
                const productId = item._id || item.id;
                const itemQuantity = Number(item.quantity) || 1;
                await reduceStock({ id: productId, quantity: itemQuantity });
            }

            toast.success("Purchase successful! Stock has been updated.");
            clearCart();
        } catch (err) {
            toast.error(err.message || "Failed to complete purchase");
        } finally {
            setIsPurchasing(false);
        }
    };

    if (cartItems.length === 0) {
        return (
            <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 max-w-md w-full text-center flex flex-col items-center gap-4 shadow-xl">
                    <div className="w-20 h-20 bg-zinc-800/80 rounded-full flex items-center justify-center text-red-500 text-3xl">
                        <FaShoppingBag />
                    </div>
                    <h2 className="text-2xl font-bold">Your Cart is Empty</h2>
                    <p className="text-zinc-400 text-sm">
                        Looks like you haven't added anything to your cart yet.
                    </p>
                    <Link
                        to="/products"
                        className="mt-2 bg-red-500 hover:bg-red-600 font-medium text-white rounded-xl px-6 py-2.5 transition text-sm flex items-center gap-2"
                    >
                        <FaArrowLeft className="text-xs" /> Start Shopping
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-white p-6 md:p-12">
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight">Shopping Cart</h1>
                        <p className="text-zinc-400 text-sm mt-1">
                            {cartCount} {cartCount === 1 ? "item" : "items"} in your cart
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            clearCart();
                            toast.success("Cart cleared");
                        }}
                        className="text-xs text-zinc-400 hover:text-red-400 transition underline cursor-pointer"
                    >
                        Clear cart
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 flex flex-col gap-4">
                        {cartItems.map((item) => {
                            const itemId = item._id || item.id;
                            const itemPrice = Number(item.price) || 0;
                            const lineTotal = itemPrice * item.quantity;

                            return (
                                <div
                                    key={itemId}
                                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition hover:border-zinc-700"
                                >
                                    <div className="flex items-center gap-4 w-full sm:w-auto">
                                        <div className="w-20 h-20 bg-zinc-800 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                                            {item.image ? (
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <FaShoppingBag className="text-zinc-600 text-xl" />
                                            )}
                                        </div>

                                        <div>
                                            <Link
                                                to={`/products/${itemId}`}
                                                className="font-bold text-white hover:text-red-400 transition"
                                            >
                                                {item.name}
                                            </Link>
                                            <p className="text-zinc-400 text-sm mt-0.5">
                                                RWF {itemPrice.toLocaleString()} each
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between w-full sm:w-auto sm:gap-6">
                                        <div className="flex items-center bg-zinc-800 rounded-xl border border-zinc-700">
                                            <button
                                                onClick={() => decreaseQuantity(itemId)}
                                                className="px-3 py-1.5 text-zinc-300 hover:text-white transition"
                                                title="Decrease quantity"
                                            >
                                                <FaMinus className="text-xs" />
                                            </button>
                                            <span className="px-3 py-1 text-sm font-semibold text-white">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => addToCart(item)}
                                                className="px-3 py-1.5 text-zinc-300 hover:text-white transition"
                                                title="Increase quantity"
                                            >
                                                <FaPlus className="text-xs" />
                                            </button>
                                        </div>

                                        <p className="font-bold text-red-400 text-base min-w-[90px] text-right">
                                            RWF {lineTotal.toLocaleString()}
                                        </p>

                                        <button
                                            onClick={() => {
                                                removeFromCart(itemId);
                                                toast.success(`${item.name} removed from cart`);
                                            }}
                                            className="text-zinc-500 hover:text-red-500 p-2 transition cursor-pointer"
                                            title="Remove item"
                                        >
                                            <FaTrash className="text-sm" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="lg:col-span-1">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-5 sticky top-6 shadow-xl">
                            <h2 className="text-lg font-bold">Order Summary</h2>

                            <div className="flex flex-col gap-3 text-sm text-zinc-400 border-b border-zinc-800 pb-5">
                                <div className="flex justify-between">
                                    <span>Total Items</span>
                                    <span className="text-white font-medium">{cartCount}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span className="text-white font-medium">RWF {cartTotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Shipping</span>
                                    <span className="text-emerald-400 font-medium">Free</span>
                                </div>
                            </div>

                            <div className="flex justify-between items-center text-lg font-bold">
                                <span>Total</span>
                                <span className="text-red-500">RWF {cartTotal.toLocaleString()}</span>
                            </div>

                            <div className="mt-2">
                                <Button
                                    buttonText={isPurchasing ? "Processing..." : "Purchase Now"}
                                    onClick={handleCheckout}
                                    disabled={isPurchasing}
                                />
                            </div>

                            <Link
                                to="/products"
                                className="text-center text-xs text-zinc-500 hover:text-zinc-300 transition"
                            >
                                Continue Shopping
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default Cart;
