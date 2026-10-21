import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import Button from "../components/Button.jsx";
import { createProductSchema } from "../validations/productValidation.js";
import { createProduct } from "../api/products.js";

export const CreateProduct = () => {
    const [serverError, setServerError] = useState("");
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(createProductSchema),
        defaultValues: {
            name: "",
            description: "",
            price: "",
            stock: "",
            imageUrl: "",
        },
    });

    const onSubmit = async (data) => {
        setServerError("");
        try {
            await createProduct(data);
            navigate("/products");
        } catch (err) {
            setServerError(err.message);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6">
            <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg p-8 rounded-2xl shadow-xl">
                <div className="mb-6">
                    <Link
                        to="/products"
                        className="text-zinc-500 hover:text-zinc-300 text-xs transition"
                    >
                        &larr; Back to Products
                    </Link>
                    <h1 className="text-xl font-bold mt-2">Create New Product</h1>
                    <p className="text-zinc-400 text-sm">
                        Add a new item to your product catalog
                    </p>
                </div>

                {serverError && (
                    <div className="mb-5 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                    {/* Product Name */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Product Name
                        </label>
                        <input
                            type="text"
                            placeholder="Wireless Mechanical Keyboard"
                            {...register("name")}
                            className={`bg-zinc-800/80 border ${
                                errors.name ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                        />
                        {errors.name && (
                            <span className="text-red-400 text-xs">{errors.name.message}</span>
                        )}
                    </div>

                    {/* Description */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Description
                        </label>
                        <textarea
                            rows="3"
                            placeholder="Compact 75% layout with hot-swappable switches..."
                            {...register("description")}
                            className={`bg-zinc-800/80 border ${
                                errors.description ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition resize-none`}
                        />
                        {errors.description && (
                            <span className="text-red-400 text-xs">
                {errors.description.message}
              </span>
                        )}
                    </div>

                    {/* Price & Stock Row */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-300">
                                Price ($)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="89.99"
                                {...register("price")}
                                className={`bg-zinc-800/80 border ${
                                    errors.price ? "border-red-500" : "border-zinc-700"
                                } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                            />
                            {errors.price && (
                                <span className="text-red-400 text-xs">
                  {errors.price.message}
                </span>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-300">
                                Stock Quantity
                            </label>
                            <input
                                type="number"
                                placeholder="25"
                                {...register("stock")}
                                className={`bg-zinc-800/80 border ${
                                    errors.stock ? "border-red-500" : "border-zinc-700"
                                } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                            />
                            {errors.stock && (
                                <span className="text-red-400 text-xs">
                  {errors.stock.message}
                </span>
                            )}
                        </div>
                    </div>

                    {/* Image URL */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Image URL (optional)
                        </label>
                        <input
                            type="text"
                            placeholder="https://images.unsplash.com/photo-..."
                            {...register("imageUrl")}
                            className={`bg-zinc-800/80 border ${
                                errors.imageUrl ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                        />
                        {errors.imageUrl && (
                            <span className="text-red-400 text-xs">
                {errors.imageUrl.message}
              </span>
                        )}
                    </div>

                    <div className="mt-4">
                        <Button
                            buttonText={isSubmitting ? "Creating..." : "Create Product"}
                            type="submit"
                            disabled={isSubmitting}
                        />
                    </div>
                </form>
            </div>
        </div>
    );
};