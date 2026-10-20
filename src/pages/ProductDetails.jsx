import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Button from "../components/Button.jsx";
import {getProductById} from "../api/products.js";

export const ProductDetails = () => {
    const { id } = useParams();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                const data = await getProductById(id);
                setProduct(data.product || data);
            } catch (err) {
                setError(err.message || "Failed to load product details");
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    if (loading) {
        return (
            <div className="h-screen bg-zinc-950 text-white flex items-center justify-center">
                <p className="text-zinc-400">Loading product...</p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4">
                <p className="text-red-400">{error || "Product not found"}</p>
                <Link to="/products" className="text-zinc-400 hover:underline text-sm">
                    &larr; Back to Products
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-white p-8">
            <div className="max-w-4xl mx-auto">
                <Link
                    to="/products"
                    className="text-zinc-400 hover:text-white transition text-sm mb-6 inline-block"
                >
                    &larr; Back to Products
                </Link>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-zinc-900 border border-zinc-800 p-8 rounded-2xl">
                    <div className="bg-zinc-800/50 rounded-xl overflow-hidden flex items-center justify-center min-h-[300px]">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="text-zinc-600">No Image Available</span>
                        )}
                    </div>

                    <div className="flex flex-col justify-between">
                        <div>
                            <h1 className="text-3xl font-bold">{product.name}</h1>
                            <p className="text-2xl font-semibold text-red-500 mt-2">
                                ${product.price}
                            </p>
                            <div className="mt-4 border-t border-zinc-800 pt-4">
                                <p className="text-zinc-400 text-sm leading-relaxed">
                                    {product.description || "No description provided."}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8">
                            <Button
                                buttonText="Add to Cart"
                                onClick={() => alert(`Added ${product.name} to cart`)}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};