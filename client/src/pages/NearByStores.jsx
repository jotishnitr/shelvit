import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import StoresSearchBar from "../components/StoresSearchBar";
import StoresResults from "../components/StoresResults";
import StoreMap from "../components/storeMap";
import StoreInventoryModal from "../Popups/StoreInventoryModal";
import { apiFetch } from "../utils/apiFetch";
import "./NearByStores.css";

export default function NearByStores({ onBrowseStore }) {
    const [stores, setStores] = useState([]);
    const [loading, setLoading] = useState(false);

    const [query, setQuery] = useState("");
    const [radius, setRadius] = useState("10");
    const [category, setCategory] = useState("all");
    const [sortBy, setSortBy] = useState("nearest");
    const [savedStoreIds, setSavedStoreIds] = useState([]);
    const [inventoryStore, setInventoryStore] = useState(null);
    const { user: savedUser, isSignedIn } = useAuth();
    const userId = savedUser?.id;
    const [userCoords, setUserCoords] = useState(() => {
        if (savedUser?.latitude != null && savedUser?.longitude != null) {
            return {
                lat: Number(savedUser.latitude),
                lng: Number(savedUser.longitude),
            };
        }
        return null;
    });
    const [filters, setFilters] = useState({
        verified: false,
        hasPickup: false,
        minRating: null,
    });

    // Auto-capture live GPS on mount so store cards show live calculated distance immediately
    useEffect(() => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserCoords({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
            },
            () => {
                // Keep saved profile coords (or null) if user denies permission
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, []);

    async function fetchStores(paramsObj) {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (paramsObj.query) params.set("q", paramsObj.query);
            if (paramsObj.radius) params.set("radius", paramsObj.radius);
            if (paramsObj.category && paramsObj.category !== "all") {
                params.set("category", paramsObj.category);
            }
            if (paramsObj.sortBy) params.set("sort", paramsObj.sortBy);
            if (
                paramsObj.userCoords?.lat != null &&
                paramsObj.userCoords?.lng != null
            ) {
                params.set("lat", paramsObj.userCoords.lat);
                params.set("lng", paramsObj.userCoords.lng);
            }
            if (paramsObj.filters.verified) params.set("verified", "true");
            if (paramsObj.filters.hasPickup) params.set("hasPickup", "true");
            if (paramsObj.filters.minRating) {
                params.set("minRating", String(paramsObj.filters.minRating));
            }

            const url = `/api/stores?${params.toString()}`;
            const response = await apiFetch(url);
            if (!response.ok) {
                throw new Error("Failed to fetch stores");
            }
            const data = await response.json();
            setStores(data);
        } catch (error) {
            console.error("Error loading nearby stores:", error);
            setStores([]);
        } finally {
            setLoading(false);
        }
    }

    async function loadSavedStoreIds() {
        if (!userId || !isSignedIn) return;
        try {
            const res = await apiFetch(
                `/api/saved-stores/${userId}`
            );
            if (!res.ok) return;
            const data = await res.json();
            setSavedStoreIds(data.map((s) => Number(s.store_id)));
        } catch (err) {
            console.error("Error loading saved store IDs:", err);
        }
    }

    useEffect(() => {
        loadSavedStoreIds();
        window.addEventListener("shelvit-stores-updated", loadSavedStoreIds);
        return () =>
            window.removeEventListener("shelvit-stores-updated", loadSavedStoreIds);
    }, [userId]);

    async function handleToggleSaveStore(storeId) {
        try {
            const res = await apiFetch(
                "/api/saved-stores/toggle",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ store_id: storeId }),
                }
            );
            if (!res.ok) return;
            const data = await res.json();
            setSavedStoreIds((prev) =>
                data.saved
                    ? [...new Set([...prev, Number(storeId)])]
                    : prev.filter((id) => id !== Number(storeId))
            );
        } catch (err) {
            console.error("Error toggling saved store:", err);
        }
    }

    useEffect(() => {
        fetchStores({ query, radius, category, sortBy, filters, userCoords });
    }, [query, radius, category, sortBy, filters, userCoords]);

    function handleToggleFilter(key) {
        setFilters((prev) => {
            if (key === "topRated") {
                return { ...prev, minRating: prev.minRating === 4.5 ? null : 4.5 };
            }
            return { ...prev, [key]: !prev[key] };
        });
    }

    return (
        <div>
            <StoresSearchBar
                totalCount={stores.length}
                radius={radius}
                onRadiusChange={setRadius}
                activeCategory={category}
                onCategoryChange={setCategory}
                sortBy={sortBy}
                onSortChange={setSortBy}
                filters={filters}
                onToggleFilter={handleToggleFilter}
                onSearch={setQuery}
                onLocationDetected={(coords) => {
                    setUserCoords(coords);
                    console.log("Captured user location:", coords);
                }}
            />

            <div className="nearby-content-grid">
                <StoresResults
                    stores={stores}
                    loading={loading}
                    savedStoreIds={savedStoreIds}
                    onToggleSave={handleToggleSaveStore}
                    onBrowseStore={(store) => setInventoryStore(store)}
                />

                <StoreMap
                    stores={stores}
                    radius={radius}
                    onRadiusChange={setRadius}
                />
            </div>

            <StoreInventoryModal
                store={inventoryStore}
                onClose={() => setInventoryStore(null)}
            />
        </div>
    );
}
