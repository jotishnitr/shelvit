import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SearchProductsBar from "../components/SearchProductsBar";
import SearchProductResults from "../components/SearchProductResults";
import ProductFiltersModal from "../Popups/ProductFiltersModal";
import { apiFetch } from "../utils/apiFetch";

export default function SearchProducts({ initialQuery = "" }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const urlQuery = searchParams.get("q") || "";
    const defaultQuery =
        urlQuery || initialQuery || "Sony WH-1000XM5 Wireless Headphones";
    const [currentQuery, setCurrentQuery] = useState(defaultQuery);
    const [currentMaxPrice, setCurrentMaxPrice] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const { user: savedUser } = useAuth();
    const [userCoords, setUserCoords] = useState(() => {
        if (savedUser?.latitude != null && savedUser?.longitude != null) {
            return {
                lat: Number(savedUser.latitude),
                lng: Number(savedUser.longitude),
            };
        }
        return null;
    });

    // Auto-capture live GPS on mount for distance filtering & Nearest Store sorting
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
                // Keep saved profile coords (or null) if denied
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, []);

    // Filters popup state
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [filters, setFilters] = useState({
        city: "",
        maxDistance: "",
        inStockOnly: false,
    });

    // Count active filters to display on the Filters (N) button
    const activeFilterCount =
        (filters.city ? 1 : 0) +
        (filters.maxDistance !== "" ? 1 : 0) +
        (filters.inStockOnly ? 1 : 0);

    async function fetchProducts(
        query,
        maxPrice,
        activeFilters = filters,
        coords = userCoords
    ) {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (query) params.set("q", query);
            if (maxPrice) params.set("maxPrice", maxPrice);
            if (activeFilters.city) params.set("city", activeFilters.city);
            if (activeFilters.maxDistance !== "") {
                params.set("maxDistance", activeFilters.maxDistance);
            }
            if (coords?.lat != null && coords?.lng != null) {
                params.set("lat", coords.lat);
                params.set("lng", coords.lng);
            }

            const url = `/api/SearchProducts/getSearchedProducts?${params.toString()}`;
            const response = await apiFetch(url);
            if (!response.ok) {
                throw new Error("Failed to fetch products");
            }
            const data = await response.json();
            const filteredData = activeFilters.inStockOnly
                ? data.filter((item) => Number(item.stock_count) > 0)
                : data;

            setProducts(filteredData);
            console.log("Search results:", filteredData);
        } catch (error) {
            console.error("Error searching products:", error);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setCurrentQuery(defaultQuery);
        fetchProducts(defaultQuery, currentMaxPrice, filters, userCoords);
    }, [defaultQuery, userCoords]);

    function handleSearch(query, targetPrice) {
        setCurrentQuery(query);
        setCurrentMaxPrice(targetPrice);
        if (query) {
            setSearchParams({ q: query });
        } else {
            setSearchParams({});
        }
        fetchProducts(query, targetPrice, filters);
    }

    function handleApplyFilters(newFilters) {
        setFilters(newFilters);
        fetchProducts(currentQuery, currentMaxPrice, newFilters);
    }

    function handleClearFilters() {
        const emptyFilters = { city: "", maxDistance: "", inStockOnly: false };
        setFilters(emptyFilters);
        fetchProducts(currentQuery, currentMaxPrice, emptyFilters);
    }

    async function handleReserve(item) {
        try {
            const response = await apiFetch(
                "/api/create-booking",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        inventory_id: item.inventory_id,
                        store_id: item.store_id,
                        product_id: item.product_id,
                    }),
                }
            );

            const data = await response.json();
            if (!response.ok) {
                alert(data.error || "Could not book this item.");
                return;
            }

            // Update stock count right away on that store's card
            setProducts((prev) =>
                prev.map((p) =>
                    p.inventory_id === item.inventory_id
                        ? { ...p, stock_count: data.remaining_stock }
                        : p
                )
            );
            alert(`Booked! Pass ID: ${data.booking.booking_code}`);
        } catch (error) {
            console.error("Error booking item:", error);
        }
    }

    return (
        <div>
            <SearchProductsBar
                initialQuery={defaultQuery}
                activeFilterCount={activeFilterCount}
                matchingStores={products.length}
                totalStores={products.length}
                onSearch={handleSearch}
                onFilterClick={() => setIsFiltersOpen(true)}
            />

            <ProductFiltersModal
                isOpen={isFiltersOpen}
                onClose={() => setIsFiltersOpen(false)}
                filters={filters}
                onApply={handleApplyFilters}
                onClear={handleClearFilters}
            />

            <SearchProductResults
                products={products}
                loading={loading}
                targetPrice={currentMaxPrice}
                onReserve={handleReserve}
            />
        </div>
    );
}
