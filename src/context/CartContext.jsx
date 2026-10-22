import { createContext, useContext, useState } from "react";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState([]);

    const addToCart = (product) => {
        setCartItems((previousItems) => {
            const productId = product._id || product.id;
            const existingItem = previousItems.find(
                (item) => (item._id || item.id) === productId
            );

            if (existingItem) {
                return previousItems.map((item) =>
                    (item._id || item.id) === productId
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [...previousItems, { ...product, id: productId, quantity: 1 }];
        });
    };

    const decreaseQuantity = (productId) => {
        setCartItems((previousItems) => {
            const existingItem = previousItems.find(
                (item) => (item._id || item.id) === productId
            );
            if (!existingItem) return previousItems;

            if (existingItem.quantity <= 1) {
                return previousItems.filter(
                    (item) => (item._id || item.id) !== productId
                );
            }

            return previousItems.map((item) =>
                (item._id || item.id) === productId
                    ? { ...item, quantity: item.quantity - 1 }
                    : item
            );
        });
    };

    const removeFromCart = (productId) => {
        setCartItems((previousItems) =>
            previousItems.filter((item) => (item._id || item.id) !== productId)
        );
    };

    const clearCart = () => {
        setCartItems([]);
    };

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const cartTotal = cartItems.reduce(
        (total, item) => total + (Number(item.price) || 0) * item.quantity,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cartItems,
                cartCount,
                cartTotal,
                addToCart,
                decreaseQuantity,
                removeFromCart,
                clearCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);

    if (context === null) {
        throw new Error("useCart must be used inside CartProvider");
    }

    return context;
};
