import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import { createProductSchema } from "../validations/productValidation.js";
import { useCreateProduct } from "../hooks/useProducts.js";
import { useCategories } from "../hooks/useCategories.js";
import toast from "react-hot-toast";

export const CreateProduct = () => {
    const navigate = useNavigate();
    const { mutate: createProduct, isPending, error: serverError, isSuccess } = useCreateProduct();
    const { data: categoriesData, isLoading: isLoadingCategories } = useCategories();

    const categories = Array.isArray(categoriesData?.data)
        ? categoriesData.data
        : Array.isArray(categoriesData)
        ? categoriesData
        : [];

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(createProductSchema),
        defaultValues: {
            name: "",
            description: "",
            price: "",
            stock: "",
            category: "",
            image: "",
        },
    });

    const onSubmit = (formData) => {
        const payload = {
            name: formData.name,
            description: formData.description,
            price: Number(formData.price),
            stock: Number(formData.stock),
            category: formData.category,
            image: formData.image || "",
        };

        createProduct(payload, {
            onSuccess: () => {
                toast.success("Product created successfully!");
                reset();
                navigate("/products");
            },
            onError: (err) => {
                toast.error(err.message || "Failed to create product");
            },
        });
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
                    <p className="text-zinc-400 text-sm">Add a new item to your product catalog</p>
                </div>

                {serverError && (
                    <div className="mb-5 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                        {serverError.message}
                    </div>
                )}

                {isSuccess && (
                    <div className="mb-5 p-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-xs text-center">
                        Product created successfully!
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Product Name</label>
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

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Category</label>
                        <select
                            {...register("category")}
                            disabled={isLoadingCategories}
                            className={`bg-zinc-800/80 border ${
                                errors.category ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-red-500 transition`}
                        >
                            <option value="" className="bg-zinc-900 text-zinc-400">
                                {isLoadingCategories ? "Loading categories..." : "Select a category"}
                            </option>
                            {categories.map((cat) => (
                                <option key={cat._id} value={cat._id} className="bg-zinc-900 text-white">
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                        {errors.category && (
                            <span className="text-red-400 text-xs">{errors.category.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Description</label>
                        <textarea
                            rows="3"
                            placeholder="Compact 75% layout with hot-swappable switches..."
                            {...register("description")}
                            className={`bg-zinc-800/80 border ${
                                errors.description ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition resize-none`}
                        />
                        {errors.description && (
                            <span className="text-red-400 text-xs">{errors.description.message}</span>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Price (RWF)</label>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="89000"
                                {...register("price")}
                                className={`bg-zinc-800/80 border ${
                                    errors.price ? "border-red-500" : "border-zinc-700"
                                } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                            />
                            {errors.price && (
                                <span className="text-red-400 text-xs">{errors.price.message}</span>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Stock Quantity</label>
                            <input
                                type="number"
                                placeholder="25"
                                {...register("stock")}
                                className={`bg-zinc-800/80 border ${
                                    errors.stock ? "border-red-500" : "border-zinc-700"
                                } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                            />
                            {errors.stock && (
                                <span className="text-red-400 text-xs">{errors.stock.message}</span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">
                            Image URL (optional)
                        </label>
                        <input
                            type="text"
                            placeholder="https://images.unsplash.com/photo-..."
                            {...register("image")}
                            className={`bg-zinc-800/80 border ${
                                errors.image ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition`}
                        />
                        {errors.image && (
                            <span className="text-red-400 text-xs">{errors.image.message}</span>
                        )}
                    </div>

                    <div className="mt-4">
                        <Button
                            buttonText={isPending ? "Creating..." : "Create Product"}
                            type="submit"
                            disabled={isPending || isSubmitting}
                        />
                    </div>
                </form>
            </div>
        </div>
    );
};
export default CreateProduct;