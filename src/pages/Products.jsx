import {getAllProducts} from "../api/products.js";
import {useEffect, useState} from "react";
import Card from "../components/Card.jsx";

export const Products = () => {

    const [error, setError] = useState("");
    const[products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchProducts = async()=>{
        try{
            setLoading(true)
            const response= await getAllProducts()
            setProducts(response.data)
        }catch(e){
            setError(e)
        }finally
        {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchProducts()
    }, []);

    return (
        <div className="bg-zinc-950 h-screen text-white flex flex-col items-center ">
            <div className=" mt-10 ">
                <p className="text-white font-black text-3xl text-center"> Products</p>
            </div>
            <div className="bg-zinc-900 flex flex-row">
           {products.map( (product) => (
                    <Card key={product._id} product={product} />
                ))}

            </div>
        </div>
    )
}