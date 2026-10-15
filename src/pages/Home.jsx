import Card from "../components/Card.jsx";
import { useState, useEffect } from "react";
import { getAllProducts } from "../api/products.js";

const Home = () => {
    const [prod, setProd] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const res = await getAllProducts();
            console.log("API returned:", res);

            setProd(res.data || []);
        } catch (e) {
            setError(e.response?.data?.message || e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    return (
        <div className="min-h-screen bg-black text-white">
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <h1 className="font-black text-[60px] md:text-[80px]">
                    Welcome to<br /> <span className="text-red-500">Easy </span> Shop
                </h1>
                <h3 className="text-zinc-500">where products meet consumers on a pitch</h3>
            </div>

            {loading && <p className="text-center text-zinc-400">Loading products...</p>}
            {error && <p className="text-center text-red-500">{error}</p>}


            <div className="flex flex-wrap justify-center gap-6 p-6">
                {prod.map((item)=>(<Card key={item._id} product={item} />))}
            </div>
        </div>
    );
};

export default Home;