import React, { useState } from "react";
import "./PriceRadar.css";
import {
    LuTarget,
    LuChevronRight,
    LuTrendingDown,
    LuPackageCheck,
    LuStore,
    LuCalendarPlus,
    LuLock,
    LuArrowRight,
    LuSpeaker,
    LuCamera,
    LuHeadphones,
} from "react-icons/lu";

const defaultAlerts = [
    {
        id: 1,
        badgeText: "Price Drop Alert!",
        badgeType: "warning",
        metaText: "Croma Electronics (4.1 km)",
        productName: "Sonos Era 300 Smart Speaker (Spatial Audio)",
        detailsText: "Dropped from ₹44,900 to ₹41,900 · Save ₹3,000 today vs online",
        stockNote: "1 Unit Left",
        buttonText: "Book Now (₹250 advance)",
        buttonType: "primary",
        image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=200&auto=format&fit=crop&q=80",
        fallbackIcon: "speaker",
    },
    {
        id: 2,
        badgeText: "Back in Stock 20m ago",
        badgeType: "teal",
        metaText: "City Camera Hub (2.4 km)",
        productName: "Sony FE 24-70mm f/2.8 GM II Lens (E-Mount)",
        detailsText: "2 brand-new units in stock · ₹1,79,900 Best Price Guaranteed",
        stockNote: "High Demand",
        buttonText: "Book Item",
        buttonType: "secondary",
        image: "https://images.unsplash.com/photo-1617005082133-548c4dd27f35?w=200&auto=format&fit=crop&q=80",
        fallbackIcon: "camera",
    },
    {
        id: 3,
        badgeText: "Available in 4 Nearby Stores",
        badgeType: "neutral",
        metaText: "Starting from ₹49,900",
        productName: "Apple AirPods Max (USB-C & Lightning)",
        detailsText: "Croma (1.8 km), Reliance Digital (2.1 km), & Vijay Sales (3.2 km)",
        stockNote: "",
        buttonText: "Compare 4 Stores",
        buttonType: "outline-arrow",
        image: "https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?w=200&auto=format&fit=crop&q=80",
        fallbackIcon: "headphones",
    },
];

export default function PriceRadar({
    title = "Price Drop & Restock Alerts",
    tagline = "Live stock and price updates from verified stores near you",
    watchlistCount = 4,
    alerts = defaultAlerts,
    onManageWatchlist,
    onItemAction,
}) {
    const [bookedIds, setBookedIds] = useState([]);
    const [loadingId, setLoadingId] = useState(null);

    const handleButtonClick = async (item) => {
        if (!onItemAction || loadingId === item.id || bookedIds.includes(item.id)) return;
        setLoadingId(item.id);
        try {
            const result = await onItemAction(item);
            if (result === true && item.buttonType !== "outline-arrow") {
                setBookedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
            }
        } finally {
            setLoadingId(null);
        }
    };

    const renderFallbackIcon = (type) => {
        if (type === "speaker") return <LuSpeaker />;
        if (type === "camera") return <LuCamera />;
        return <LuHeadphones />;
    };

    const renderBadgeIcon = (type) => {
        if (type === "warning") return <LuTrendingDown />;
        if (type === "teal") return <LuPackageCheck />;
        return <LuStore />;
    };

    return (
        <section className="price-radar-container" aria-label="Price Drop and Restock Alerts">
            {/* Section Header */}
            <div className="radar-header-container">
                <div className="radar-header-left">
                    <div className="radar-title-row">
                        <LuTarget className="radar-icon" />
                        <h2 className="radar-header-title">{title}</h2>
                    </div>
                    <p className="radar-tagline">{tagline}</p>
                </div>

                <button
                    type="button"
                    className="manage-watchlist-btn"
                    onClick={onManageWatchlist}
                >
                    <span>Manage Saved List ({watchlistCount} Items)</span>
                    <LuChevronRight className="watchlist-arrow" />
                </button>
            </div>

            {/* Alerts List */}
            <div className="radar-items-list">
                {alerts.length === 0 ? (
                    <div
                        className="radar-item-row"
                        style={{
                            justifyContent: "center",
                            textAlign: "center",
                            padding: "28px 16px",
                            color: "var(--text-secondary, #64748b)",
                        }}
                    >
                        <p style={{ margin: 0, fontSize: "0.95rem" }}>
                            No price drops or restock alerts from your saved stores yet.
                        </p>
                    </div>
                ) : (
                alerts.map((item) => {
                    const isBooked = bookedIds.includes(item.id);
                    const isOutOfStock =
                        item.stock_count !== null &&
                        item.stock_count !== undefined &&
                        Number(item.stock_count) <= 0;

                    return (
                        <div key={item.id} className="radar-item-row">
                            {/* Left: Product Thumbnail + Details */}
                            <div className="radar-item-left">
                                <div className="radar-thumb-box">
                                    <img
                                        src={item.image}
                                        alt={item.productName}
                                        className="radar-thumb-img"
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                            const fallback = e.currentTarget.nextElementSibling;
                                            if (fallback) fallback.style.display = "flex";
                                        }}
                                    />
                                    <div className="radar-thumb-fallback">
                                        {renderFallbackIcon(item.fallbackIcon)}
                                    </div>
                                </div>

                                <div className="radar-item-info">
                                    <div className="radar-badge-row">
                                        <span className={`radar-badge radar-badge-${item.badgeType}`}>
                                            <span className="radar-badge-icon">
                                                {renderBadgeIcon(item.badgeType)}
                                            </span>
                                            <span>{item.badgeText}</span>
                                        </span>
                                        <span className="radar-meta-text">{item.metaText}</span>
                                    </div>

                                    <h3 className="radar-product-name">{item.productName}</h3>
                                    <p className="radar-product-details">{item.detailsText}</p>
                                </div>
                            </div>

                            {/* Right: Stock Note + Action Button */}
                            <div className="radar-item-right">
                                {item.stockNote && (
                                    <span className="radar-stock-note">{item.stockNote}</span>
                                )}

                                <button
                                    type="button"
                                    className={`radar-action-btn radar-btn-${item.buttonType} ${
                                        isBooked ? "is-booked" : ""
                                    }`}
                                    disabled={isBooked || isOutOfStock || loadingId === item.id}
                                    onClick={() => handleButtonClick(item)}
                                >
                                    {item.buttonType === "primary" && (
                                        <>
                                            <LuCalendarPlus className="radar-btn-icon" />
                                            <span>
                                                {isBooked
                                                    ? "Booked ✓"
                                                    : isOutOfStock
                                                    ? "Out of Stock"
                                                    : loadingId === item.id
                                                    ? "Booking..."
                                                    : item.buttonText}
                                            </span>
                                        </>
                                    )}

                                    {item.buttonType === "secondary" && (
                                        <>
                                            <LuLock className="radar-btn-icon" />
                                            <span>
                                                {isBooked
                                                    ? "Booked ✓"
                                                    : isOutOfStock
                                                    ? "Out of Stock"
                                                    : loadingId === item.id
                                                    ? "Booking..."
                                                    : item.buttonText}
                                            </span>
                                        </>
                                    )}

                                    {item.buttonType === "outline-arrow" && (
                                        <>
                                            <span>{item.buttonText}</span>
                                            <LuArrowRight className="radar-btn-icon" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    );
                })
                )}
            </div>
        </section>
    );
}
