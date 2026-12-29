import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { apiFetch } from "../utils/apiFetch";

const PartnerStoreContext = createContext({
    ownedStores: [],
    activeStore: null,
    activeStoreId: null,
    storesLoading: false,
    setActiveStore: () => {},
    reloadStores: async () => {},
});

export function PartnerStoreProvider({ children }) {
    const { user, isSignedIn } = useAuth();
    const isPartner = isSignedIn && user?.role === "partner";

    const [ownedStores, setOwnedStores] = useState([]);
    const [activeStore, setActiveStore] = useState(null);
    const [storesLoading, setStoresLoading] = useState(false);

    async function reloadStores(preferredStoreId = null) {
        if (!isPartner) {
            setOwnedStores([]);
            setActiveStore(null);
            return;
        }

        setStoresLoading(true);
        try {
            const res = await apiFetch("/api/partner/stores");
            if (!res.ok) return;
            const data = await res.json();
            const list = data.ownedStores || [];
            setOwnedStores(list);

            setActiveStore((prev) => {
                if (preferredStoreId) {
                    const found = list.find((s) => s.id === preferredStoreId);
                    if (found) return found;
                }
                if (prev && list.some((s) => s.id === prev.id)) {
                    return list.find((s) => s.id === prev.id);
                }
                return list[0] || null;
            });
        } catch (err) {
            console.error("Error loading partner stores:", err);
        } finally {
            setStoresLoading(false);
        }
    }

    useEffect(() => {
        reloadStores();
    }, [isPartner, user?.id]);

    return (
        <PartnerStoreContext.Provider
            value={{
                ownedStores,
                activeStore,
                activeStoreId: activeStore?.id ?? null,
                storesLoading,
                setActiveStore,
                reloadStores,
            }}
        >
            {children}
        </PartnerStoreContext.Provider>
    );
}

export function usePartnerStore() {
    return useContext(PartnerStoreContext);
}
