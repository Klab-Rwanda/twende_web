import "./App.css";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import {BrowserRouter, Route, Routes} from "react-router-dom";
import {About} from "./pages/About.jsx";
import {Footer} from "./components/Footer.jsx";
import {Products} from "./pages/Products.jsx";
import {Login} from "./pages/Login.jsx";
import {Register} from "./pages/Register.jsx";
import {ProductDetails} from "./pages/ProductDetails.jsx";
import {CreateProduct} from "./pages/CreateProduct.jsx";

function App() {
  return( <>

    <BrowserRouter>

      <Navbar/>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/about" element={<About/>}/>
        <Route path="/products" element={<Products/>}/>
        <Route path="/products/:id" element={<ProductDetails/>}/>
        <Route path="/login" element={<Login/>}/>
        <Route path="/register" element={<Register/>}/>
        <Route path="/create-products" element={<CreateProduct/>}/>
      </Routes>
      <Footer/>
    </BrowserRouter>
  </>);
}

export default App;
