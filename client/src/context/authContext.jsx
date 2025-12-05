import { createContext, useContext, useState, useEffect} from "react";
import { registerUser, logInUser, handleOAuthCallback } from "../services/authService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            // Check if we're on the OAuth callback route
            const isOAuthCallback = window.location.pathname === '/oauth-success' || 
                                   window.location.search.includes('token=');
            
            if (isOAuthCallback) {
                const urlParams = new URLSearchParams(window.location.search);
                const tokenFromUrl = urlParams.get('token');
                
                if (tokenFromUrl) {
                    try {
                        // Decode the JWT to get user info
                        const tokenParts = tokenFromUrl.split('.');
                        if (tokenParts.length === 3) {
                            const payload = JSON.parse(atob(tokenParts[1]));
                            
                            // Create user object from JWT payload
                            const userObj = {
                                email: payload.email || payload.sub,
                                name: payload.name || payload.email?.split('@')[0],
                                provider: 'GOOGLE'
                            };
                            
                            setUser(userObj);
                            setToken(tokenFromUrl);
                            setIsAuthenticated(true);
                            localStorage.setItem("user", JSON.stringify(userObj));
                            localStorage.setItem("token", tokenFromUrl);
                            
                            // Redirect to home and clean up URL
                            window.history.replaceState({}, document.title, '/');
                        }
                    } catch (error) {
                        console.error("OAuth callback error:", error);
                        window.history.replaceState({}, document.title, '/');
                    }
                }
            } else {
                // Check for stored credentials
                const storedUser = localStorage.getItem("user");
                const storedToken = localStorage.getItem("token");

                if (storedUser && storedToken) {
                    setUser(JSON.parse(storedUser));
                    setToken(storedToken);
                    setIsAuthenticated(true);
                }
            }
            
            setLoading(false);
        };

        initAuth();
    }, []);

    const login = async (userData) => {
        const res = await logInUser(userData);
        const userObj = res.data.user;
        const tokenValue = res.data.accessToken;
        
        setUser(userObj);
        setToken(tokenValue);
        setIsAuthenticated(true);
        localStorage.setItem("user", JSON.stringify(userObj));
        localStorage.setItem("token", tokenValue);
    };

    const register = async (userData) => {
        const res = await registerUser(userData);
        const userObj = res.data.user;
        const tokenValue = res.data.accessToken;
        
        setUser(userObj);
        setToken(tokenValue);
        setIsAuthenticated(true);
        localStorage.setItem("user", JSON.stringify(userObj));
        localStorage.setItem("token", tokenValue);
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        setIsAuthenticated(false);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            isAuthenticated,
            loading,
            login,
            register,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};