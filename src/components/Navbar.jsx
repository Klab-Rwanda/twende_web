import React from "react";
import Button from "./Button.jsx";
import {NavLink} from "react-router-dom";

const Navbar = () => {
  return <nav className="flex justify-between font-black bg-white px-4 py-2">
    <h2 className="text-2xl font-zinc-950 tracking-tight">
      EASY <span className="text-red-500">SHOP</span>
    </h2>
    <ul className="flex gap-4  font-thin scale-90 hover:scale-98 hover:transition-all hover:duration-300">
      <NavLink to="/">
        <li className="hover:text-red-500 hover:font-semibold">Home</li></NavLink>
      <NavLink to="/about"><li className="hover:text-red-500 hover:font-semibold">About us</li></NavLink>
        <NavLink to="/products"><li className="hover:text-red-500 hover:font-semibold">Products</li></NavLink>

    </ul>
    <span className="text-black"><NavLink to="/login"><Button  buttonText="Login"/></NavLink> </span>
  </nav>;
};

export default Navbar;
