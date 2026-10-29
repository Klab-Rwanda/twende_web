import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import { useProduct, useUpdateProduct, useDeleteProduct, useReduceStock } from "../hooks/useProducts.js";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { FaEdit, FaTrash, FaTimes, FaSave, FaArrowLeft } from "react-icons/fa";
import toast from "react-hot-toast";


export const ProductDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { user } = useAuth();

    const canManage = user?.role === "Seller" || user?.role === "Admin";

    const { data, isLoading, isError, error } = useProduct(id);
    const { mutate: updateProductMutation, isPending: isUpdating } = useUpdateProduct();
    const { mutate: deleteProductMutation, isPending: isDeleting } = useDeleteProduct();
    const { mutate: reduceStockMutation, isPending: isPurchasing } = useReduceStock();

    const [isEditing, setIsEditing] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [editForm, setEditForm] = useState({
        name: "",
        price: "",
        stock: "",
        description: "",
        image: "",
    });

    const product = data?.product ?? data?.data ?? data;

    const startEditing = () => {
        setEditForm({
            name: product.name || "",
            price: product.price ?? "",
            stock: product.stock ?? "",
            description: product.description || "",
            image: product.image || "",
            category: product.category?._id || product.category || "",
        });
        setIsEditing(true);
    };

    const handleSaveEdit = (e) => {
        e.preventDefault();
        updateProductMutation(
            {
                id,
                data: {
                    name: editForm.name,
                    price: Number(editForm.price),
                    stock: Number(editForm.stock),
                    description: editForm.description,
                    image: editForm.image,
                    category: editForm.category || product.category,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Product updated successfully!");
                    setIsEditing(false);
                },
                onError: (err) => {
                    toast.error(err.message || "Failed to update product");
                },
            }
        );
    };

    const handleDelete = () => {
        deleteProductMutation(id, {
            onSuccess: () => {
                toast.success("Product deleted successfully");
                navigate("/products");
            },
            onError: (err) => {
                toast.error(err.message || "Failed to delete product");
                setShowDeleteModal(false);
            },
        });
    };

    const handleAddToCart = () => {
        addToCart({
            ...product,
            id: product._id || id,
        });
        toast.success(`${product.name} added to cart!`);
    };

    const handlePurchase = () => {
        if (!user) {
            toast.error("Please login to make a purchase");
            navigate("/login");
            return;
        }

        if (!product || Number(product.stock) <= 0) {
            toast.error("Product is out of stock");
            return;
        }

        const productId = product._id || id;
        reduceStockMutation(
            { id: productId, quantity: 1 },
            {
                onSuccess: () => {
                    toast.success(`Purchased 1 ${product.name}! Stock updated.`);
                },
                onError: (err) => {
                    toast.error(err.message || "Purchase failed");
                },
            }
        );
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
                <p className="text-zinc-400">Loading product...</p>
            </div>
        );
    }

    if (isError || !product) {
        return (
            <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4">
                <p className="text-red-400">{error?.message || "Product not found"}</p>
                <Link to="/products" className="text-zinc-400 hover:underline text-sm flex items-center gap-2">
                    <FaArrowLeft className="text-xs" /> Back to Products
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-white p-6 md:p-12">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <Link
                        to="/products"
                        className="text-zinc-400 hover:text-white transition text-sm flex items-center gap-2"
                    >
                        <FaArrowLeft className="text-xs" /> Back to Products
                    </Link>

                    {canManage && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={startEditing}
                                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            >
                                <FaEdit /> Edit Product
                            </button>
                            <button
                                onClick={() => setShowDeleteModal(true)}
                                className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            >
                                <FaTrash /> Delete
                            </button>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-zinc-900 border border-zinc-800 p-6 md:p-8 rounded-2xl shadow-xl">
                    <div className="bg-zinc-800/50 rounded-xl overflow-hidden flex items-center justify-center min-h-[320px]">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover max-h-[400px]"
                            />
                        ) : (
                            <span className="text-zinc-600 text-sm">No Image Available</span>
                        )}
                    </div>

                    <div className="flex flex-col justify-between">
                        <div className="flex flex-col gap-3">
                            <h1 className="text-3xl font-black">{product.name}</h1>
                            <p className="text-2xl font-bold text-red-500">
                                RWF {Number(product.price || 0).toLocaleString()}
                            </p>

                            <div className="flex items-center gap-2 text-xs text-zinc-400">
                                <span>Stock:</span>
                                <span className={product.stock > 0 ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                                    {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
                                </span>
                            </div>

                            <div className="mt-4 border-t border-zinc-800 pt-4">
                                <h3 className="text-xs uppercase tracking-wider text-zinc-500 font-bold mb-1">Description</h3>
                                <p className="text-zinc-400 text-sm leading-relaxed">
                                    {product.description || "No description provided."}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 pt-4 border-t border-zinc-800 flex items-center gap-3">
                            <Button
                                buttonText="Add to Cart"
                                onClick={handleAddToCart}
                                disabled={Number(product.stock) <= 0}
                            />
                            <Button
                                buttonText={isPurchasing ? "Purchasing..." : "Purchase"}
                                onClick={handlePurchase}
                                disabled={isPurchasing || Number(product.stock) <= 0}
                                className="bg-emerald-600 hover:bg-emerald-700"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {isEditing && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
                        <div className="flex justify-between items-center mb-5 pb-3 border-b border-zinc-800">
                            <h2 className="text-lg font-bold">Edit Product</h2>
                            <button
                                onClick={() => setIsEditing(false)}
                                className="text-zinc-400 hover:text-white"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4 text-sm">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-zinc-400 font-medium">Product Name</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.name}
                                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                    className="bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2 text-white outline-none focus:border-red-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs text-zinc-400 font-medium">Price (RWF)</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        step="0.01"
                                        value={editForm.price}
                                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                                        className="bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2 text-white outline-none focus:border-red-500"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs text-zinc-400 font-medium">Stock</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={editForm.stock}
                                        onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                                        className="bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2 text-white outline-none focus:border-red-500"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-zinc-400 font-medium">Image URL</label>
                                <input
                                    type="text"
                                    value={editForm.image}
                                    onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                                    placeholder="https://..."
                                    className="bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2 text-white outline-none focus:border-red-500"
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-zinc-400 font-medium">Description</label>
                                <textarea
                                    rows="3"
                                    value={editForm.description}
                                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                    className="bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2 text-white outline-none focus:border-red-500 resize-none"
                                />
                            </div>

                            <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-zinc-800">
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isUpdating}
                                    className="bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold text-xs px-5 py-2 rounded-xl transition flex items-center gap-1.5"
                                >
                                    <FaSave /> {isUpdating ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showDeleteModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center flex flex-col items-center gap-4">
                        <div className="w-12 h-12 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center text-xl">
                            <FaTrash />
                        </div>
                        <div>
                            <h3 className="text-base font-bold">Delete Product?</h3>
                            <p className="text-xs text-zinc-400 mt-1">
                                Are you sure you want to delete <span className="text-white font-medium">{product.name}</span>? This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex gap-3 w-full mt-2">
                            <button
                                onClick={() => setShowDeleteModal(false)}
                                className="flex-1 py-2 rounded-xl text-xs font-semibold bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="flex-1 py-2 rounded-xl text-xs font-semibold bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white transition"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
export default ProductDetails;