import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext({
    user: null,
    isSignedIn: false,
    authLoading: true,
    setUser: () => {},
    refreshUser: async () => {},
    clearUser: () => {},
});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    async function refreshUser() {
        try {
            const response = await fetch("/api/auth/me", {
                credentials: "include",
            });
            if (!response.ok) {
                setUser(null);
                return null;
            }
            const data = await response.json();
            setUser(data.user || null);
            return data.user || null;
        } catch {
            setUser(null);
            return null;
        } finally {
            setAuthLoading(false);
        }
    }

    useEffect(() => {
        refreshUser();
    }, []);

    function clearUser() {
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isSignedIn: Boolean(user),
                authLoading,
                setUser,
                refreshUser,
                clearUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
