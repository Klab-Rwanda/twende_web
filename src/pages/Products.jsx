import Card from "../components/Card.jsx";
import { Link, useSearchParams } from "react-router-dom";
import { useProducts } from "../hooks/useProducts.js";
import { FaTimes } from "react-icons/fa";


export const Products = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const searchTerm = searchParams.get("search") || "";

    const { data, isLoading, isError, error } = useProducts();
    const allProducts = data?.data ?? [];

    const filteredProducts = searchTerm
        ? allProducts.filter((product) => {
              const nameMatch = product.name?.toLowerCase().includes(searchTerm.toLowerCase());
              const descMatch = product.description?.toLowerCase().includes(searchTerm.toLowerCase());
              return nameMatch || descMatch;
          })
        : allProducts;

    if (isLoading) {
        return (
            <div className="bg-zinc-950 min-h-screen text-white flex items-center justify-center">
                <p className="text-zinc-400">Loading products...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="bg-zinc-950 min-h-screen text-white flex items-center justify-center">
                <p className="text-red-400">{error.message || "Failed to load products"}</p>
            </div>
        );
    }

    return (
        <div className="bg-zinc-950 min-h-screen text-white flex flex-col items-center px-4 py-10">
            <div className="text-center mb-6">
                <h1 className="text-white font-black text-3xl">Products</h1>
                {searchTerm && (
                    <div className="flex items-center justify-center gap-2 mt-3">
                        <span className="text-zinc-400 text-sm">
                            Results for <span className="text-red-400 font-semibold">"{searchTerm}"</span>
                        </span>
                        <button
                            onClick={() => setSearchParams({})}
                            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-2.5 py-1 rounded-full flex items-center gap-1 transition cursor-pointer"
                        >
                            <FaTimes /> Clear search
                        </button>
                    </div>
                )}
            </div>

            {filteredProducts.length === 0 ? (
                <div className="text-center py-16">
                    <p className="text-zinc-400 text-base">No products found matching your search.</p>
                    {searchTerm && (
                        <button
                            onClick={() => setSearchParams({})}
                            className="mt-4 text-xs text-red-400 hover:underline cursor-pointer"
                        >
                            View all products
                        </button>
                    )}
                </div>
            ) : (
                <div className="flex flex-row flex-wrap justify-center gap-6 max-w-6xl w-full">
                    {filteredProducts.map((product) => (
                        <Link key={product._id} to={`/products/${product._id}`}>
                            <Card product={product} />
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};
export default Products;