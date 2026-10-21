import React from "react";
import Button from "./Button.jsx";
import {NavLink} from "react-router-dom";
import {FaSearch} from "react-icons/fa";

const Navbar = () => {

  const token = localStorage.getItem("token");




  return <nav className="flex justify-between bg-white px-4 py-2">
    <div className="flex gap-5 items-center ">
      <h2 className="text-2xl text-zinc-950 font-black  tracking-tight">
        EASY <span className="text-red-500">SHOP</span>
      </h2>
      <ul className="flex gap-4  font-thin scale-90 hover:scale-98 hover:transition-all hover:duration-300 ">

          <li className="hover:text-red-500 hover:font-semibold"><NavLink to="/">Home</NavLink></li>


          <li className="hover:text-red-500 hover:font-semibold"><NavLink to="/about">About us</NavLink></li>


          <li className="hover:text-red-500 hover:font-semibold"><NavLink to="/products">Products</NavLink></li>


      </ul>
    </div>
    <div className="relative">
      <FaSearch className="text-gray-300 absolute left-[10px] mt-[5px]"/>
      <input type="search" className="text-[15px] border border-gray-300 px-8 py-0.5 rounded-3xl outline-none focus:border-red-500"
             placeholder="Enter your product..."/>
    </div>
    <span className="text-black"><NavLink to="/login"><Button buttonText={token?`logout`:`Login`}/></NavLink> </span>
  </nav>;
};

export default Navbar;
