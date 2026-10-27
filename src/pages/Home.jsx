import Card from "../components/Card.jsx";
import { useState, useEffect } from "react";
import { getAllProducts } from "../api/products.js";
import {Link} from "react-router-dom";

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
        <div className="min-h-screen bg-zinc-950 text-white items-center py-15">
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <h1 className="font-normal uppercase text-[10px] md:text-[9px] tracking-[0.5em]">
                    <span className="text-red-500">Welcome to EasyShop </span>
                </h1>
                <h3 className="font-black text-[60px] md:text-[80px] leading-tight">Find your <br/>next <span
                    className="text-red-500">favorite</span>
                </h3>
                <h3 className="text-zinc-500 text-[15px]">Discover quality products at prices you'll love. Everything you need, all in <br/>one place  </h3>
            </div>
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <Link to="/products"><button className="bg-red-500 font-semibold px-3 py-3 rounded-3xl ">Explore Products</button></Link>
            </div>

            {loading && <p className="text-center text-zinc-400 ">Loading products...</p>}
            {error && <p className="text-center text-red-500">{error}</p>}


            <div className="flex flex-wrap justify-center gap-6 p-6">
                {prod.map((item)=>(<Card key={item._id} product={item} />))}
            </div>
        </div>
    );
};

export default Home;