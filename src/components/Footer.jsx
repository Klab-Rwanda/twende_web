import {Link} from "react-router-dom";

export const Footer = () => {
    return (
        <footer className="bg-zinc-950 text-white px-8 md:px-16 pt-16 pb-8 border-t border-zinc-800">

            <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

                <div className="space-y-4">
                    <h2 className="text-2xl font-black tracking-tight">
                        <Link to="/">EASY <span className="text-red-500">SHOP</span></Link>
                    </h2>
                    <p className="text-zinc-400 text-sm">
                        Easy shopping, better choices.
                    </p>

                    <div className="pt-4">
                        <p className="font-semibold text-sm mb-2">Newsletter</p>
                        <div className="flex items-center bg-zinc-900 border border-zinc-700 rounded-full p-1 max-w-xs">
                            <input
                                type="email"
                                placeholder="Enter your email"
                                className="bg-transparent px-3 py-1 text-sm outline-none w-full text-zinc-200 placeholder-zinc-500"
                            />
                            <button
                                className="bg-red-500 hover:bg-red-600 text-white text-xs font-semibold px-4 py-2 rounded-full transition">
                                Subscribe
                            </button>
                        </div>
                        
                    </div>
                </div>


                <div>
                    <h3 className="text-red-500 font-bold mb-4">Shop</h3>
                    <ul className="space-y-2 text-sm text-zinc-400">
                        <li className="hover:text-white cursor-pointer transition"><Link to="/products">All
                            Products</Link></li>

                    </ul>
                </div>


                <div>
                    <h3 className="text-red-500 font-bold mb-4">Company</h3>
                    <ul className="space-y-2 text-sm text-zinc-400">
                        <Link to="/about">
                            <li className="hover:text-white cursor-pointer transition">About us</li>
                        </Link>

                    </ul>
                </div>


                <div className="space-y-3 text-sm">
                    <h3 className="text-red-500 font-bold mb-4">Find us</h3>
                    <p className="text-zinc-400">+250 791 705 733</p>
                </div>
            </div>

            <div className="mt-12 pt-6 border-t border-zinc-900 flex flex-col md:flex-row justify-center items-center text-xs text-zinc-500 gap-4">
                <p> 2026 EasyShop.</p>

            </div>
        </footer>
    );
};