import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import { createCategorySchema } from "../validations/categoryValidation.js";
import { useCategories, useCreateCategory } from "../hooks/useCategories.js";
import toast from "react-hot-toast";

export const CreateCategory = () => {
    const navigate = useNavigate();
    const { mutate: createCategory, isPending, error: serverError, isSuccess } = useCreateCategory();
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
        resolver: zodResolver(createCategorySchema),
        defaultValues: {
            name: "",
            description: "",
        },
    });

    const onSubmit = (formData) => {
        const payload = {
            name: formData.name.trim(),
            description: formData.description ? formData.description.trim() : "",
        };

        createCategory(payload, {
            onSuccess: () => {
                toast.success("Category created successfully!");
                reset();
            },
            onError: (err) => {
                toast.error(err.message || "Failed to create category");
            },
        });
    };

    return (
        <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6">
            <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg p-8 rounded-2xl shadow-xl flex flex-col gap-6">
                <div>
                    <Link
                        to="/products"
                        className="text-zinc-500 hover:text-zinc-300 text-xs transition"
                    >
                        &larr; Back to Products
                    </Link>
                    <h1 className="text-xl font-bold mt-2">Create New Category</h1>
                    <p className="text-zinc-400 text-sm">Add a new product category (Admin only)</p>
                </div>

                {serverError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                        {serverError.message}
                    </div>
                )}

                {isSuccess && (
                    <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-xs text-center">
                        Category created successfully!
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-zinc-300">Category Name</label>
                        <input
                            type="text"
                            placeholder="e.g. Computers & Laptops"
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
                        <label className="text-xs font-semibold text-zinc-300">Description (Optional)</label>
                        <textarea
                            rows="3"
                            placeholder="Brief description of this category..."
                            {...register("description")}
                            className={`bg-zinc-800/80 border ${
                                errors.description ? "border-red-500" : "border-zinc-700"
                            } rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500 transition resize-none`}
                        />
                        {errors.description && (
                            <span className="text-red-400 text-xs">{errors.description.message}</span>
                        )}
                    </div>

                    <div className="mt-2">
                        <Button
                            buttonText={isPending ? "Creating..." : "Create Category"}
                            type="submit"
                            disabled={isPending || isSubmitting}
                        />
                    </div>
                </form>

                <div className="border-t border-zinc-800 pt-5">
                    <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                        Existing Categories ({categories.length})
                    </h2>
                    {isLoadingCategories ? (
                        <p className="text-xs text-zinc-500">Loading categories...</p>
                    ) : categories.length === 0 ? (
                        <p className="text-xs text-zinc-500">No categories found.</p>
                    ) : (
                        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                            {categories.map((cat) => (
                                <span
                                    key={cat._id}
                                    className="bg-zinc-800 border border-zinc-700/80 text-zinc-300 text-xs px-3 py-1 rounded-lg"
                                >
                                    {cat.name}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
export default CreateCategory;
