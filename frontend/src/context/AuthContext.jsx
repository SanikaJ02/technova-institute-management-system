
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setUnauthorizedHandler } from "../services/api";
import { getTokenExpiry, isTokenExpired } from "../utils/jwt";

const AuthContext = createContext(null);

const KEYS = ["token", "role", "email", "name"];

const clearStorage = () => KEYS.forEach((k) => localStorage.removeItem(k));

// Restore a saved session, but never trust an expired token
function readSession() {
    const token = localStorage.getItem("token");

    if (!token) return null;

    if (isTokenExpired(token)) {
        clearStorage();
        return null;
    }

    return {
        token,
        role: localStorage.getItem("role"),
        email: localStorage.getItem("email"),
        name: localStorage.getItem("name")
    };
}

export function AuthProvider({ children }) {

    const [session, setSession] = useState(readSession);

    // Message shown on the login page after an automatic logout
    const [sessionMessage, setSessionMessage] = useState("");

    // Store logged-in user details
    const login = useCallback((userData) => {
        localStorage.setItem("token", userData.token);
        localStorage.setItem("role", userData.role);
        localStorage.setItem("email", userData.email);

        if (userData.name) localStorage.setItem("name", userData.name);
        else localStorage.removeItem("name");

        setSessionMessage("");
        setSession({
            token: userData.token,
            role: userData.role,
            email: userData.email,
            name: userData.name || null
        });
    }, []);

    // Clear logged-in user details
    const logout = useCallback(() => {
        clearStorage();
        setSession(null);
    }, []);

    const expireSession = useCallback(() => {
        clearStorage();
        setSession(null);
        setSessionMessage("Your session has expired. Please sign in again.");
    }, []);

    // 1) Any 401 from the backend means the token is no longer accepted
    useEffect(() => {
        setUnauthorizedHandler(() => {
            if (localStorage.getItem("token")) expireSession();
        });

        return () => setUnauthorizedHandler(null);
    }, [expireSession]);

    // 2) Log out automatically at the moment the JWT expires (backend: 24h)
    const token = session?.token;

    useEffect(() => {
        if (!token) return undefined;

        const expiry = getTokenExpiry(token);

        if (!expiry) return undefined;

        const timer = setTimeout(expireSession, Math.max(expiry - Date.now(), 0));

        return () => clearTimeout(timer);
    }, [token, expireSession]);

    // 3) Keep several browser tabs in sync (logout in one tab logs out the rest)
    useEffect(() => {
        const onStorage = (event) => {
            if (event.key === "token" && !event.newValue) {
                setSession(null);
            }
        };

        window.addEventListener("storage", onStorage);

        return () => window.removeEventListener("storage", onStorage);
    }, []);

    const value = useMemo(
        () => ({
            token: session?.token ?? null,
            role: session?.role ?? null,
            email: session?.email ?? null,
            name: session?.name ?? null,
            isAuthenticated: Boolean(session?.token),
            sessionMessage,
            clearSessionMessage: () => setSessionMessage(""),
            login,
            logout
        }),
        [session, sessionMessage, login, logout]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom hook to access authentication details
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}
