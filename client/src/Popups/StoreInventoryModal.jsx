import { useEffect, useMemo, useState } from "react";
import {
    LuX,
    LuStore,
    LuSearch,
    LuPackage,
    LuExternalLink,
    LuClock,
    LuMapPin,
    LuShoppingBag,
    LuNavigation,
    LuCheck,
} from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh } from "../utils/refreshBus";
import "./StoreInventoryModal.css";

function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

const MAX_COST_LIMIT = 500000;

export default function StoreInventoryModal({ store, onClose }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [searchText, setSearchText] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [maxPrice, setMaxPrice] = useState(MAX_COST_LIMIT);

    const [bagKeys, setBagKeys] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("shelvit-bag") || "[]").map(
                (i) => i.inventory_id ?? i.id
            );
        } catch {
            return [];
        }
    });
    const [bookingId, setBookingId] = useState(null);
    const [bookedIds, setBookedIds] = useState([]);

    useEffect(() => {
        if (!store?.id) return;
        setSearchText("");
        setSelectedCategory("all");
        setMaxPrice(MAX_COST_LIMIT);
        setErrorMsg("");
        setBookedIds([]);

        async function fetchInventory() {
            setLoading(true);
            try {
                const res = await apiFetch(
                    `/api/stores/${store.id}/inventory`
                );
                if (!res.ok) {
                    setErrorMsg("Could not load this store's products.");
                    setProducts([]);
                    return;
                }
                const data = await res.json();
                setProducts(data.products || []);
            } catch (error) {
                console.error("Error loading store inventory:", error);
                setErrorMsg("Server error. Please try again in a moment.");
                setProducts([]);
            } finally {
                setLoading(false);
            }
        }

        fetchInventory();
    }, [store?.id]);

    function handleToggleBag(item) {
        const key = item.inventory_id;
        let current = [];
        try {
            current = JSON.parse(localStorage.getItem("shelvit-bag") || "[]");
        } catch {
            current = [];
        }
        const exists = current.some((i) => (i.inventory_id ?? i.id) === key);
        const enriched = {
            ...item,
            store_name: store.name,
            store_address: store.address || "",
            city: store.city || "",
        };
        const updated = exists
            ? current.filter((i) => (i.inventory_id ?? i.id) !== key)
            : [...current, enriched];

        localStorage.setItem("shelvit-bag", JSON.stringify(updated));
        setBagKeys(updated.map((i) => i.inventory_id ?? i.id));
        window.dispatchEvent(new Event("shelvit-bag-updated"));
    }

    function handleDirections() {
        const destination = [store.name, store.address, store.city]
            .filter(Boolean)
            .join(", ");
        if (!destination) return;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            destination
        )}`;
        window.open(mapsUrl, "_blank", "noopener,noreferrer");
    }

    async function handleBookNow(item) {
        if (item.stock_count <= 0 || bookingId === item.inventory_id) return;
        setBookingId(item.inventory_id);
        setErrorMsg("");

        try {
            const res = await apiFetch(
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
            const data = await res.json();

            if (!res.ok) {
                setErrorMsg(data.error || "Could not book this item.");
                return;
            }

            // Update remaining stock count live inside the modal
            setProducts((prev) =>
                prev.map((p) =>
                    p.inventory_id === item.inventory_id
                        ? { ...p, stock_count: data.remaining_stock }
                        : p
                )
            );
            setBookedIds((prev) =>
                prev.includes(item.inventory_id)
                    ? prev
                    : [...prev, item.inventory_id]
            );
            emitDataRefresh();
        } catch (error) {
            console.error("Error booking product:", error);
            setErrorMsg("Server error while booking this item. Please try again.");
        } finally {
            setBookingId(null);
        }
    }

    const categories = useMemo(() => {
        const set = new Set();
        products.forEach((p) => {
            if (p.category) set.add(p.category);
        });
        return Array.from(set).sort();
    }, [products]);

    const filteredProducts = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return products.filter((p) => {
            const matchesSearch =
                !q ||
                p.name.toLowerCase().includes(q) ||
                p.brand.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                p.model_number.toLowerCase().includes(q);

            const matchesCategory =
                selectedCategory === "all" ||
                p.category.toLowerCase() === selectedCategory.toLowerCase();

            const matchesPrice = Number(p.price || 0) <= maxPrice;

            return matchesSearch && matchesCategory && matchesPrice;
        });
    }, [products, searchText, selectedCategory, maxPrice]);

    if (!store) return null;

    return (
        <div
            className="sim-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${store.name} inventory`}
            onClick={onClose}
        >
            <div className="sim-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <header className="sim-header">
                    <div className="sim-store-info">
                        <span className="sim-store-icon" aria-hidden="true">
                            <LuStore />
                        </span>
                        <div>
                            <h2 className="sim-title">{store.name}</h2>
                            <p className="sim-meta">
                                {store.area && (
                                    <span className="sim-meta-item">
                                        <LuMapPin aria-hidden="true" />
                                        {store.area}
                                    </span>
                                )}
                                {store.opening_hours && (
                                    <span className="sim-meta-item">
                                        <LuClock aria-hidden="true" />
                                        {store.opening_hours}
                                    </span>
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="sim-close-btn"
                        onClick={onClose}
                        aria-label="Close inventory popup"
                    >
                        <LuX />
                    </button>
                </header>

                {/* Search, Category & Cost Range */}
                <div className="sim-filters-panel">
                    <div className="sim-search-row">
                        <div className="sim-search-wrap">
                            <LuSearch
                                className="sim-search-icon"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                className="sim-search-input"
                                placeholder="Search products inside this store..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                            />
                        </div>

                        <select
                            className="sim-category-select"
                            value={selectedCategory}
                            onChange={(e) =>
                                setSelectedCategory(e.target.value)
                            }
                            aria-label="Filter by category"
                        >
                            <option value="all">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>

                        <span className="sim-count-pill">
                            {filteredProducts.length}{" "}
                            {filteredProducts.length === 1 ? "item" : "items"}
                        </span>
                    </div>

                    <div className="sim-price-range-row">
                        <label
                            htmlFor="sim-max-price"
                            className="sim-range-label"
                        >
                            Max Cost: <strong>{formatINR(maxPrice)}</strong>
                        </label>
                        <input
                            id="sim-max-price"
                            type="range"
                            min="0"
                            max={MAX_COST_LIMIT}
                            step="500"
                            className="sim-range-slider"
                            value={maxPrice}
                            onChange={(e) =>
                                setMaxPrice(Number(e.target.value))
                            }
                        />
                        <span className="sim-range-bound">
                            ₹0 – ₹5,00,000
                        </span>
                    </div>
                </div>

                {/* Product List */}
                <div className="sim-body">
                    {errorMsg && (
                        <div className="sim-inline-error" role="alert">
                            {errorMsg}
                        </div>
                    )}

                    {loading ? (
                        <div className="sim-empty">
                            Loading products from {store.name}...
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="sim-empty">
                            {products.length === 0
                                ? "No products listed in this store yet."
                                : "No matching products found in this store."}
                        </div>
                    ) : (
                        <div className="sim-grid">
                            {filteredProducts.map((item) => {
                                const isOut = item.stock_count === 0;
                                const isLow =
                                    item.stock_count > 0 &&
                                    item.stock_count <= 2;
                                const savings =
                                    item.mrp && item.mrp > item.price
                                        ? item.mrp - item.price
                                        : 0;
                                const inBag = bagKeys.includes(
                                    item.inventory_id
                                );
                                const isBooked = bookedIds.includes(
                                    item.inventory_id
                                );
                                const isBooking =
                                    bookingId === item.inventory_id;

                                return (
                                    <article
                                        key={item.inventory_id}
                                        className="sim-product-card"
                                    >
                                        <div className="sim-prod-top">
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className="sim-thumb"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display =
                                                            "none";
                                                    }}
                                                />
                                            ) : (
                                                <span
                                                    className="sim-thumb-placeholder"
                                                    aria-hidden="true"
                                                >
                                                    <LuPackage />
                                                </span>
                                            )}

                                            <div className="sim-prod-info">
                                                <div className="sim-prod-title-row">
                                                    <h3 className="sim-prod-name">
                                                        {item.name}
                                                    </h3>
                                                    <span
                                                        className={`sim-stock-pill ${
                                                            isOut
                                                                ? "out"
                                                                : isLow
                                                                ? "low"
                                                                : "in"
                                                        }`}
                                                    >
                                                        {isOut
                                                            ? "Out of Stock"
                                                            : `${item.stock_count} left`}
                                                    </span>
                                                </div>
                                                <p className="sim-prod-sub">
                                                    {item.brand
                                                        ? `${item.brand} · `
                                                        : ""}
                                                    {item.category}
                                                    {item.model_number
                                                        ? ` · ${item.model_number}`
                                                        : ""}
                                                </p>
                                                {item.edition_specs && (
                                                    <p className="sim-prod-specs">
                                                        {item.edition_specs}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="sim-price-strip">
                                            <div className="sim-price-block">
                                                <span className="sim-price">
                                                    {formatINR(item.price)}
                                                </span>
                                                {savings > 0 && (
                                                    <span className="sim-save">
                                                        Save{" "}
                                                        {formatINR(savings)}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="sim-advance-note">
                                                {formatINR(item.advance_amount)}{" "}
                                                Refundable Advance
                                            </span>
                                        </div>

                                        {/* Action Buttons Row */}
                                        <div className="sim-actions-row">
                                            <div className="sim-actions-left">
                                                {item.product_info_by_store && (
                                                    <a
                                                        href={
                                                            item.product_info_by_store
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="sim-act-btn"
                                                    >
                                                        <LuExternalLink />
                                                        <span>Store Page</span>
                                                    </a>
                                                )}
                                                <button
                                                    type="button"
                                                    className={`sim-act-btn ${
                                                        inBag ? "in-bag" : ""
                                                    }`}
                                                    onClick={() =>
                                                        handleToggleBag(item)
                                                    }
                                                >
                                                    <LuShoppingBag />
                                                    <span>
                                                        {inBag
                                                            ? "In Bag"
                                                            : "Add to Bag"}
                                                    </span>
                                                </button>
                                            </div>

                                            <div className="sim-actions-right">
                                                <button
                                                    type="button"
                                                    className="sim-act-btn"
                                                    onClick={handleDirections}
                                                >
                                                    <LuNavigation />
                                                    <span>Directions</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`sim-book-btn ${
                                                        isBooked ? "booked" : ""
                                                    }`}
                                                    disabled={
                                                        isOut ||
                                                        isBooking ||
                                                        isBooked
                                                    }
                                                    onClick={() =>
                                                        handleBookNow(item)
                                                    }
                                                >
                                                    {isBooked ? (
                                                        <>
                                                            <LuCheck />
                                                            <span>Booked</span>
                                                        </>
                                                    ) : isBooking ? (
                                                        <span>Booking...</span>
                                                    ) : isOut ? (
                                                        <span>
                                                            Out of Stock
                                                        </span>
                                                    ) : (
                                                        <span>Book Now</span>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
