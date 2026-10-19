import hero from "../assets/hero.png";
import Button from "./Button.jsx";

const Card = ({product}) => {

    const isAppliance = product.category.name==="Appliances"
    const isrodImage=product.image

    return (
        <div className="flex justify-center p-6 bg-zinc-950 text-red-50 ">
            <div className="bg-zinc-950 p-4  rounded-lg hover:shadow-md shadow-red-900/50">
                <div className="rounded relative">
                    <span
                        className="text-xs  font-bold absolute border border-blue-500  rounded-3xl p-1 top-2 right-2 bg-blue-500/20 text-blue-100 ">{product.category.name} </span>

                    <img src={product.image || "https://placehold.co/400"} alt="product image" onError={(e)=>{e.currentTarget.src="https://placehold.co/600x400/transparent/F00"}} className="h-[200px] w-[250px] bg-zinc-800 rounded-4xl"/>

                </div>
                <div className="flex flex-col mt-4">
                    <h1 className="text-base font-bold ">{product.name}</h1>
                    <h1 className="text-xs ">{product.description} </h1>


                </div>
                <div className="flex justify-between items-center mt-2">
                    <h1 className="text-xs text-red-500 font-bold">FRW {product.price} </h1>
                    <Button buttonText="Buy"/>
                </div>
            </div>

        </div>
    );
};

export default Card;