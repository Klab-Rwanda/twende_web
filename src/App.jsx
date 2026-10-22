import "./App.css";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { About } from "./pages/About.jsx";
import { Footer } from "./components/Footer.jsx";
import { Products } from "./pages/Products.jsx";
import { Login } from "./pages/Login.jsx";
import { Register } from "./pages/Register.jsx";
import { ProductDetails } from "./pages/ProductDetails.jsx";
import { CreateProduct } from "./pages/CreateProduct.jsx";
import { Cart } from "./pages/Cart.jsx";
import { Profile } from "./pages/Profile.jsx";
import { CreateCategory } from "./pages/CreateCategory.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

function App() {
    return (
        <>
            <BrowserRouter>
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/products" element={<Products />} />

                    <Route
                        path="/login"
                        element={
                            <ProtectedRoute redirectIfAuth>
                                <Login />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/register"
                        element={
                            <ProtectedRoute redirectIfAuth>
                                <Register />
                            </ProtectedRoute>
                        }
                    />

                    <Route path="/cart" element={<Cart />} />

                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />

                    <Route path="/products/:id" element={<ProductDetails />} />

                    <Route
                        path="/create-products"
                        element={
                            <ProtectedRoute allowedRoles={["Seller", "Admin"]}>
                                <CreateProduct />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/create-category"
                        element={
                            <ProtectedRoute allowedRoles={["Admin"]}>
                                <CreateCategory />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/create-categories"
                        element={
                            <ProtectedRoute allowedRoles={["Admin"]}>
                                <CreateCategory />
                            </ProtectedRoute>
                        }
                    />
                </Routes>
                <Footer />
            </BrowserRouter>
        </>
    );
}

export default App;
