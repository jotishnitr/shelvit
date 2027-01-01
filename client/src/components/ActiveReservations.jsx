import React from "react";
import "./ActiveReservations.css";
import {
    LuCircleCheck,
    LuClock,
    LuStore,
    LuQrCode,
    LuNavigation,
    LuHistory,
    LuTicket,
    LuMessageSquare,
    LuHeadphones,
    LuCamera,
    LuExternalLink,
    LuTrash2,
} from "react-icons/lu";

const ActionIcon = ({ type }) => {
    switch (type) {
        case "qr":
            return <LuQrCode />;
        case "directions":
            return <LuNavigation />;
        case "extend":
            return <LuHistory />;
        case "ticket":
            return <LuTicket />;
        case "chat":
            return <LuMessageSquare />;
        case "external":
            return <LuExternalLink />;
        case "delete":
        case "cancel":
            return <LuTrash2 />;
        default:
            return null;
    }
};

export default function ActiveReservations({
    reservations = [],
    onActionClick,
    deletingId = null,
    unreadChatCounts = {},
}) {
    return (
        <section
            className="active-reservations-section"
            aria-label="Active Bookings and Pickup Passes"
        >
            {/* Section Header */}
            <div className="reservations-header-container">
                <div className="reservations-header-left">
                    <span className="live-pulse-dot" aria-hidden="true" />
                    <h2 className="reservations-header-title">
                        Active Bookings &amp; Pickup Passes
                    </h2>
                </div>
                <p className="reservations-header-hint">
                    Show QR pass or Booking ID at store counter
                </p>
            </div>

            {/* 2-Column Booking Cards Grid */}
            {reservations.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                    No active bookings yet.
                </p>
            ) : (
            <div className="reservations-grid">
                {reservations.map((item) => (
                    <article key={item.id} className="reservation-card">
                        {/* Top Status Row */}
                        <div className="reservation-status-row">
                            <span
                                className={`res-status-pill res-status-${item.statusType}`}
                            >
                                <LuCircleCheck className="res-status-icon" />
                                <span>{item.statusText}</span>
                            </span>

                            <span
                                className={`res-expiry-pill res-expiry-${item.expiryType}`}
                            >
                                <LuClock className="res-expiry-icon" />
                                <span>{item.expiryText}</span>
                            </span>
                        </div>

                        {/* Product & Store Details */}
                        <div className="reservation-product-row">
                            <div className="reservation-thumb-box">
                                <img
                                    src={item.productImage}
                                    alt={item.productName}
                                    className="reservation-thumb-img"
                                    onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                        const fallback =
                                            e.currentTarget.nextElementSibling;
                                        if (fallback) fallback.style.display = "flex";
                                    }}
                                />
                                <div className="reservation-thumb-fallback">
                                    {item.fallbackType === "camera" ? (
                                        <LuCamera />
                                    ) : (
                                        <LuHeadphones />
                                    )}
                                </div>
                            </div>

                            <div className="reservation-info-col">
                                <div className="reservation-meta-top">
                                    <span className="reservation-pass-code">
                                        {item.passCode}
                                    </span>
                                    <span
                                        className={
                                            item.pickupSpotStyle === "pill"
                                                ? "pickup-spot-pill"
                                                : "pickup-spot-text"
                                        }
                                    >
                                        {item.pickupSpot}
                                    </span>
                                </div>

                                <h3 className="reservation-product-title">
                                    {item.productName}
                                </h3>
                                <p className="reservation-product-edition">
                                    {item.productEdition}
                                </p>

                                <div className="reservation-store-block">
                                    <div className="reservation-store-name-row">
                                        <LuStore className="store-inline-icon" />
                                        <span className="store-name-bold">
                                            {item.storeName}
                                        </span>
                                        <span className="store-distance-text">
                                            ({item.storeDistance})
                                        </span>
                                    </div>
                                    <p className="reservation-store-address">
                                        {item.storeAddress}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Payment / Advance Summary Box */}
                        <div className="reservation-payment-box">
                            <div className="payment-col-left">
                                <span className="payment-label">
                                    {item.advanceLabel}
                                </span>
                                <span className="payment-advance-value">
                                    {item.advanceValue}
                                </span>
                            </div>

                            <div className="payment-col-right">
                                <span className="payment-label">
                                    {item.balanceLabel}
                                </span>
                                <div className="payment-price-row">
                                    <span className="payment-price-main">
                                        {item.balancePrice}
                                    </span>
                                    {item.originalPrice && (
                                        <span className="payment-price-mrp">
                                            {item.originalPrice}
                                        </span>
                                    )}
                                    {item.priceTagNote && (
                                        <span className="payment-price-note">
                                            {item.priceTagNote}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="reservation-actions-row">
                            {item.actions.map((action) => {
                                const isDeletingThis =
                                    action.icon === "delete" &&
                                    deletingId === item.bookingId;
                                const unreadCount =
                                    action.icon === "chat"
                                        ? Number(unreadChatCounts[item.bookingId] || 0)
                                        : 0;

                                return (
                                    <button
                                        key={action.label}
                                        type="button"
                                        className={`res-action-btn res-btn-${action.variant}${
                                            action.icon === "chat" ? " res-chat-btn" : ""
                                        }`}
                                        disabled={isDeletingThis}
                                        onClick={() =>
                                            onActionClick && onActionClick(item, action)
                                        }
                                    >
                                        <span className="res-btn-icon">
                                            <ActionIcon type={action.icon} />
                                        </span>
                                        <span>
                                            {isDeletingThis
                                                ? "Cancelling..."
                                                : action.label}
                                        </span>
                                        {unreadCount > 0 && (
                                            <span
                                                className="chat-unread-badge"
                                                aria-hidden="true"
                                            >
                                                {unreadCount > 9 ? "9+" : unreadCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </article>
                ))}
            </div>
            )}
        </section>
    );
}
