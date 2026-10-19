
import { createContext, useContext, useState } from "react";

// 1. Create the context
const CartContext = createContext(null);

// 2. Create the Provider
export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState([]);

    // Add a product to the cart
    const addToCart = (product) => {
        setCartItems((previousItems) => {
            const existingItem = previousItems.find(
                (item) => item.id === product.id
            );

            if (existingItem) {
                return previousItems.map((item) =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [...previousItems, { ...product, quantity: 1 }];
        });
    };

    // Remove a product completely
    const removeFromCart = (productId) => {
        setCartItems((previousItems) =>
            previousItems.filter((item) => item.id !== productId)
        );
    };

    // Calculate total number of items
    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    // Calculate total price
    const cartTotal = cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    // 3. Share state and functions
    return (
        <CartContext.Provider
            value={{
                cartItems,
                cartCount,
                cartTotal,
                addToCart,
                removeFromCart
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

// 4. Custom hook for using the context
export const useCart = () => {
    const context = useContext(CartContext);

    if (context === null) {
        throw new Error("useCart must be used inside CartProvider");
    }

    return context;
};
