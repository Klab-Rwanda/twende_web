import Button from "./Button.jsx";
import { useCart } from "../context/CartContext.jsx";
import toast from "react-hot-toast";

const Card = ({ product }) => {
    const { addToCart } = useCart();
    const categoryName = product?.category?.name || product?.category || "Product";

    const handleAddToCart = (e) => {
        e.preventDefault();
        e.stopPropagation();


        addToCart({
            ...product,
            id: product._id || product.id,
        });
        toast.success(`${product.name} added to cart!`);
    };

    return (
        <div className="flex justify-center p-3 text-white transition transform hover:-translate-y-1">
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl w-[260px] flex flex-col justify-between hover:border-zinc-700 shadow-md">
                <div className="rounded-xl relative overflow-hidden bg-zinc-800">
                    <span className="text-[10px] font-bold absolute border border-red-500/30 rounded-full px-2 py-0.5 top-2 right-2 bg-red-500/20 text-red-300 backdrop-blur-xs">
                        {categoryName}
                    </span>

                    <img
                        src={product.image || "https://placehold.co/400"}
                        alt={product.name}
                        onError={(e) => {
                            e.currentTarget.src = "https://placehold.co/400x300/18181b/ffffff?text=Product";
                        }}
                        className="h-[180px] w-full object-cover"
                    />
                </div>

                <div className="flex flex-col mt-3 gap-1">
                    <h3 className="text-sm font-bold text-white truncate">{product.name}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {product.description || "No description available"}
                    </p>
                </div>

                <div className="flex justify-between items-center mt-4 pt-3 border-t border-zinc-800">
                    <span className="text-sm text-red-500 font-bold">
                        RWF {Number(product.price || 0).toLocaleString()}
                    </span>
                    <Button buttonText="Add to Cart" onClick={handleAddToCart} />
                </div>
            </div>
        </div>
    );
};

export default Card;