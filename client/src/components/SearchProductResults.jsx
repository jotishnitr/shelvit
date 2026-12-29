import { useState } from "react";
import "./SearchProductResults.css";
import {
    LuBell,
    LuCircleCheck,
    LuPackage,
    LuMapPin,
    LuExternalLink,
    LuShoppingBag,
} from "react-icons/lu";

function formatINR(amount) {
    if (amount == null || Number.isNaN(Number(amount))) return "₹0";
    return "₹" + Number(amount).toLocaleString("en-IN");
}

export default function SearchProductResults({
    products = [],
    loading = false,
    targetPrice = null,
    onReserve,
    onDirections,
}) {
    const [sortBy, setSortBy] = useState("price");
    const [onlyInStock, setOnlyInStock] = useState(false);
    const [onlyUnderTarget, setOnlyUnderTarget] = useState(false);
    const [alertProductIds, setAlertProductIds] = useState([]);
    const [bookedIds, setBookedIds] = useState([]);
    const [bagKeys, setBagKeys] = useState(() => {
        try {
            const items = JSON.parse(localStorage.getItem("zelmora-bag") || "[]");
            return items.map((i) => i.inventory_id ?? i.id);
        } catch {
            return [];
        }
    });

    if (loading) {
        return (
            <section className="spr-wrapper" aria-live="polite">
                <div className="spr-state-card">Searching nearby stores...</div>
            </section>
        );
    }

    if (!products || products.length === 0) {
        return (
            <section className="spr-wrapper" aria-live="polite">
                <div className="spr-state-card">
                    <h3 className="spr-empty-title">No products found nearby</h3>
                    <p className="spr-empty-text">
                        Try searching another product name, increasing your target price, or
                        clearing filters.
                    </p>
                </div>
            </section>
        );
    }

    function getItemKey(item) {
        return item.inventory_id ?? item.id;
    }

    function handleBookClick(item) {
        const key = getItemKey(item);
        if (!bookedIds.includes(key)) {
            setBookedIds([...bookedIds, key]);
        }
        if (onReserve) {
            onReserve(item);
        }
    }

    function handleToggleBag(item) {
        const key = getItemKey(item);
        let current = [];
        try {
            current = JSON.parse(localStorage.getItem("zelmora-bag") || "[]");
        } catch {
            current = [];
        }
        const exists = current.some((i) => (i.inventory_id ?? i.id) === key);
        const updated = exists
            ? current.filter((i) => (i.inventory_id ?? i.id) !== key)
            : [...current, item];

        localStorage.setItem("zelmora-bag", JSON.stringify(updated));
        setBagKeys(updated.map((i) => i.inventory_id ?? i.id));
        window.dispatchEvent(new Event("zelmora-bag-updated"));
    }

    function handleToggleAlert(groupKey) {
        setAlertProductIds((prev) =>
            prev.includes(groupKey)
                ? prev.filter((id) => id !== groupKey)
                : [...prev, groupKey]
        );
    }

    function handleDirectionsClick(item) {
        if (onDirections) {
            onDirections(item);
            return;
        }
        const destination = [item.store_name, item.store_address, item.city]
            .filter(Boolean)
            .join(", ");
        if (!destination) return;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            destination
        )}`;
        window.open(mapsUrl, "_blank", "noopener,noreferrer");
    }

    // Apply quick filter chips
    let displayedProducts = [...products];
    if (onlyInStock) {
        displayedProducts = displayedProducts.filter(
            (item) => Number(item.stock_count) > 0
        );
    }
    if (onlyUnderTarget && targetPrice) {
        displayedProducts = displayedProducts.filter(
            (item) => Number(item.price) <= Number(targetPrice)
        );
    }

    // Group offers by distinct product name (so searching "Sony" shows Headphones AND PS5 separately!)
    const groupedMap = new Map();
    displayedProducts.forEach((item) => {
        const groupKey = item.name || String(item.product_id ?? item.inventory_id);
        if (!groupedMap.has(groupKey)) {
            groupedMap.set(groupKey, {
                groupKey,
                product: item,
                offers: [],
            });
        }
        groupedMap.get(groupKey).offers.push(item);
    });

    const productGroups = Array.from(groupedMap.values()).map((group) => {
        const sortedOffers = [...group.offers].sort((a, b) => {
            if (sortBy === "distance") {
                return Number(a.distance_km || 0) - Number(b.distance_km || 0);
            }
            if (sortBy === "stock") {
                return Number(b.stock_count || 0) - Number(a.stock_count || 0);
            }
            return Number(a.price || 0) - Number(b.price || 0);
        });

        const prices = sortedOffers
            .map((o) => Number(o.price))
            .filter((n) => !Number.isNaN(n));
        const minPrice = prices.length ? Math.min(...prices) : 0;
        const maxPrice = prices.length ? Math.max(...prices) : 0;

        return {
            ...group,
            offers: sortedOffers,
            minPrice,
            maxPrice,
        };
    });

    return (
        <section className="spr-wrapper" aria-label="Product Search Results">
            {/* Quick Filter Chips & Sort Row */}
            <div className="spr-controls-row">
                <div className="spr-chips-group">
                    <button
                        type="button"
                        className={`spr-chip ${onlyInStock ? "spr-chip-active" : ""}`}
                        onClick={() => setOnlyInStock((prev) => !prev)}
                    >
                        In Stock Now
                    </button>

                    {targetPrice && (
                        <button
                            type="button"
                            className={`spr-chip ${onlyUnderTarget ? "spr-chip-teal" : ""}`}
                            onClick={() => setOnlyUnderTarget((prev) => !prev)}
                        >
                            Under Target ({formatINR(targetPrice)})
                        </button>
                    )}

                    <span className="spr-chip spr-chip-static">Verified Stores</span>
                    <span className="spr-chip spr-chip-static">Same-Day Pickup</span>
                </div>

                <div className="spr-sort-group">
                    <label htmlFor="spr-sort-select" className="spr-sort-label">
                        Sort by:
                    </label>
                    <select
                        id="spr-sort-select"
                        className="spr-sort-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="price">Lowest Price</option>
                        <option value="distance">Nearest Store</option>
                        <option value="stock">Most Stock</option>
                    </select>
                </div>
            </div>

            {/* Distinct Product Groups */}
            {productGroups.length === 0 ? (
                <div className="spr-state-card">
                    <p className="spr-empty-text">
                        No stores match these quick filters. Turn off a filter chip above to
                        see all {products.length} stores.
                    </p>
                </div>
            ) : (
                productGroups.map((group) => {
                    const primaryProduct = group.product;
                    const cityName = primaryProduct.city || "your area";
                    const isAlertSet = alertProductIds.includes(group.groupKey);

                    return (
                        <div key={group.groupKey} className="spr-product-group">
                            {/* Product Summary Card */}
                            <div className="spr-summary-card">
                                <div className="spr-summary-left">
                                    <div className="spr-summary-thumb">
                                        {primaryProduct.image_url ? (
                                            <img
                                                src={primaryProduct.image_url}
                                                alt={primaryProduct.name}
                                                className="spr-thumb-img"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = "none";
                                                    const fallback =
                                                        e.currentTarget.nextElementSibling;
                                                    if (fallback)
                                                        fallback.style.display = "flex";
                                                }}
                                            />
                                        ) : null}
                                        <div
                                            className="spr-thumb-fallback"
                                            style={{
                                                display: primaryProduct.image_url
                                                    ? "none"
                                                    : "flex",
                                            }}
                                        >
                                            <LuPackage />
                                        </div>
                                    </div>

                                    <div className="spr-summary-info">
                                        <div className="spr-summary-title-row">
                                            <h2 className="spr-summary-title">
                                                {primaryProduct.name}
                                            </h2>
                                            {primaryProduct.model_number && (
                                                <span className="spr-model-badge">
                                                    Model: {primaryProduct.model_number} ·
                                                    Verified
                                                </span>
                                            )}
                                        </div>
                                        {primaryProduct.edition_specs && (
                                            <p className="spr-summary-specs">
                                                {primaryProduct.edition_specs}
                                            </p>
                                        )}
                                        <p className="spr-summary-price-range">
                                            {group.minPrice === group.maxPrice
                                                ? `${formatINR(group.minPrice)}`
                                                : `${formatINR(
                                                      group.minPrice
                                                  )} – ${formatINR(group.maxPrice)}`}{" "}
                                            across {group.offers.length}{" "}
                                            {group.offers.length === 1
                                                ? "store"
                                                : "stores"}{" "}
                                            in {cityName}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className={`spr-alert-btn ${isAlertSet ? "is-set" : ""}`}
                                    onClick={() => handleToggleAlert(group.groupKey)}
                                >
                                    <LuBell className="spr-alert-icon" />
                                    <span>
                                        {isAlertSet
                                            ? "Price Alert Set ✓"
                                            : "Set Price Alert"}
                                    </span>
                                </button>
                            </div>

                            {/* 2-Column Store Offers Grid for THIS Product */}
                            <div className="spr-grid">
                                {group.offers.map((item) => {
                                    const itemKey = getItemKey(item);
                                    const priceNum = Number(item.price);
                                    const mrpNum = item.mrp ? Number(item.mrp) : null;
                                    const stockCount = Number(item.stock_count || 0);
                                    const isLowest = priceNum === group.minPrice;
                                    const meetsTarget =
                                        targetPrice && priceNum <= Number(targetPrice);
                                    const aboveTarget =
                                        targetPrice && priceNum > Number(targetPrice);
                                    const isBooked = bookedIds.includes(itemKey);

                                    return (
                                        <article key={itemKey} className="spr-store-card">
                                            {/* Top Badges & Price */}
                                            <div className="spr-store-top">
                                                <div className="spr-store-info">
                                                    <div className="spr-badges-row">
                                                        <span className="spr-badge spr-badge-verified">
                                                            <LuCircleCheck className="spr-badge-icon" />
                                                            <span>Verified Store</span>
                                                        </span>
                                                        {isLowest && (
                                                            <span className="spr-badge spr-badge-lowest">
                                                                Lowest Price
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h3 className="spr-store-name">
                                                        {item.store_name ||
                                                            "Local Partner Store"}
                                                    </h3>

                                                    <p className="spr-store-meta">
                                                        <LuMapPin className="spr-meta-pin" />
                                                        <span>
                                                            {item.distance_km
                                                                ? `${item.distance_km} km away`
                                                                : "Nearby"}
                                                            {item.city
                                                                ? ` · ${item.city}`
                                                                : ""}
                                                        </span>
                                                    </p>
                                                </div>

                                                <div className="spr-price-block">
                                                    <div className="spr-price-main">
                                                        {formatINR(priceNum)}
                                                    </div>
                                                    {meetsTarget && (
                                                        <div className="spr-price-status status-good">
                                                            Within Your Budget
                                                        </div>
                                                    )}
                                                    {aboveTarget && (
                                                        <div className="spr-price-status status-warn">
                                                            {formatINR(
                                                                priceNum -
                                                                    Number(targetPrice)
                                                            )}{" "}
                                                            above target
                                                        </div>
                                                    )}
                                                    {!targetPrice &&
                                                        mrpNum &&
                                                        mrpNum > priceNum && (
                                                            <div className="spr-price-status status-good">
                                                                Save{" "}
                                                                {formatINR(
                                                                    mrpNum - priceNum
                                                                )}{" "}
                                                                on MRP
                                                            </div>
                                                        )}
                                                </div>
                                            </div>

                                            {/* Stock & Category Row */}
                                            <div className="spr-stock-row">
                                                <span
                                                    className={`spr-stock-pill ${
                                                        stockCount === 0
                                                            ? "stock-out"
                                                            : stockCount <= 2
                                                            ? "stock-low"
                                                            : "stock-ok"
                                                    }`}
                                                >
                                                    {stockCount === 0
                                                        ? "Out of Stock"
                                                        : stockCount <= 2
                                                        ? `Only ${stockCount} left`
                                                        : `${stockCount} units in stock`}
                                                </span>

                                                <span className="spr-sync-text">
                                                    {item.brand ? `${item.brand} · ` : ""}
                                                    {item.category || "In-Store Pickup"}
                                                </span>
                                            </div>

                                            {/* Footer: Refundable Advance & Buttons */}
                                            <div className="spr-store-footer">
                                                <span className="spr-advance-text">
                                                    {formatINR(item.advance_amount || 250)}{" "}
                                                    Refundable Advance
                                                </span>

                                                <div className="spr-actions-group">
                                                    {item.product_info_by_store && (
                                                        <a
                                                            href={
                                                                item.product_info_by_store
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="spr-btn-directions spr-btn-external"
                                                        >
                                                            <LuExternalLink />
                                                            <span>Store Page</span>
                                                        </a>
                                                    )}

                                                    <button
                                                        type="button"
                                                        className={`spr-btn-bag ${
                                                            bagKeys.includes(itemKey)
                                                                ? "in-bag"
                                                                : ""
                                                        }`}
                                                        onClick={() =>
                                                            handleToggleBag(item)
                                                        }
                                                    >
                                                        <LuShoppingBag />
                                                        <span>
                                                            {bagKeys.includes(itemKey)
                                                                ? "In Bag"
                                                                : "Add to Bag"}
                                                        </span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="spr-btn-directions"
                                                        onClick={() =>
                                                            handleDirectionsClick(item)
                                                        }
                                                    >
                                                        Directions
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={`spr-btn-book ${
                                                            isBooked ? "is-booked" : ""
                                                        }`}
                                                        disabled={stockCount === 0}
                                                        onClick={() =>
                                                            handleBookClick(item)
                                                        }
                                                    >
                                                        {isBooked
                                                            ? "Booked ✓"
                                                            : stockCount === 0
                                                            ? "Unavailable"
                                                            : "Book for Pickup"}
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })
            )}
        </section>
    );
}
