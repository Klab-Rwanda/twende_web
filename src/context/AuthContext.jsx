import { createContext, useContext, useState, useEffect } from "react";

function decodeToken(token) {
    try {
        const payload = token.split(".")[1];
        return JSON.parse(atob(payload));
    } catch {
        return null;
    }
}


function isTokenExpired(decoded) {
    if (!decoded || !decoded.exp) return false;
    return decoded.exp * 1000 < Date.now();
}

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const savedToken = localStorage.getItem("token");
        if (savedToken) {
            const decoded = decodeToken(savedToken);
            if (decoded && !isTokenExpired(decoded)) {
                setToken(savedToken);
                setUser(decoded);
            } else {
                localStorage.removeItem("token");
                setToken(null);
                setUser(null);
            }
        }
        setIsLoading(false);
    }, []);

    const login = (newToken) => {
        const decoded = decodeToken(newToken);
        if (!decoded) return;
        localStorage.setItem("token", newToken);
        setToken(newToken);
        setUser(decoded);
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === null) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return context;
};
