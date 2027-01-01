import React, { useState } from "react";
import "./PastBookings.css";
import {
    LuHistory,
    LuArrowRight,
    LuCircleCheck,
    LuCircleX,
    LuClock,
    LuRotateCcw,
    LuHeadphones,
    LuCamera,
    LuPackage,
} from "react-icons/lu";

function formatShortDate(dateValue) {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function formatINR(amount) {
    if (amount == null || Number.isNaN(Number(amount))) return "";
    return "₹" + Number(amount).toLocaleString("en-IN");
}

function renderFallbackIcon(productName = "") {
    const lower = productName.toLowerCase();
    if (lower.includes("camera") || lower.includes("lens")) return <LuCamera />;
    if (lower.includes("headphone") || lower.includes("airpod")) return <LuHeadphones />;
    return <LuPackage />;
}

export default function PastBookings({
    bookings = [],
    onViewDetails,
    onRebook,
    rebookingId = null,
}) {
    const [showAll, setShowAll] = useState(false);

    const visibleBookings = showAll ? bookings : bookings.slice(0, 5);
    const hasMore = bookings.length > 5;

    return (
        <section
            className="past-bookings-section"
            aria-label="Past Bookings and History"
        >
            <div className="past-bookings-card">
                {/* Header */}
                <div className="past-bookings-header">
                    <div className="past-bookings-header-left">
                        <div className="past-bookings-title-row">
                            <LuHistory className="past-bookings-icon" />
                            <h2 className="past-bookings-title">
                                Past Bookings &amp; History
                            </h2>
                        </div>
                        <p className="past-bookings-subtitle">
                            View your completed and cancelled bookings and quickly re-book items
                        </p>
                    </div>

                    {hasMore && (
                        <button
                            type="button"
                            className="past-view-all-btn"
                            onClick={() => setShowAll((prev) => !prev)}
                        >
                            <span>
                                {showAll
                                    ? "Show Less"
                                    : `View Full History (${bookings.length})`}
                            </span>
                            <LuArrowRight className="past-view-all-arrow" />
                        </button>
                    )}
                </div>

                {/* List */}
                <div className="past-bookings-list">
                    {bookings.length === 0 ? (
                        <div className="past-bookings-empty">
                            <p>No completed or cancelled bookings yet.</p>
                        </div>
                    ) : (
                        visibleBookings.map((booking) => {
                            const statusLower = (booking.status || "").toLowerCase();
                            const isCompleted =
                                statusLower === "completed" || statusLower === "done";
                            const isExpired = statusLower === "expired";
                            const totalPrice =
                                Number(booking.advance_paid || 0) +
                                Number(booking.balance_due || 0);
                            const isRebooking = rebookingId === booking.id;
                            const isOutOfStock =
                                booking.stock_count !== null &&
                                booking.stock_count !== undefined &&
                                Number(booking.stock_count) <= 0;

                            return (
                                <div key={booking.id} className="past-booking-row">
                                    {/* Left: Thumbnail + Details */}
                                    <div className="past-booking-left">
                                        <div className="past-thumb-box">
                                            {booking.product_image ? (
                                                <img
                                                    src={booking.product_image}
                                                    alt={booking.product_name}
                                                    className="past-thumb-img"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                        const fallback =
                                                            e.currentTarget.nextElementSibling;
                                                        if (fallback) fallback.style.display = "flex";
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className="past-thumb-fallback"
                                                style={{
                                                    display: booking.product_image ? "none" : "flex",
                                                }}
                                            >
                                                {renderFallbackIcon(booking.product_name)}
                                            </div>
                                        </div>

                                        <div className="past-booking-info">
                                            <div className="past-meta-row">
                                                <span
                                                    className={`past-status-badge ${
                                                        isCompleted
                                                            ? "past-status-completed"
                                                            : isExpired
                                                            ? "past-status-expired"
                                                            : "past-status-cancelled"
                                                    }`}
                                                >
                                                    {isCompleted ? (
                                                        <LuCircleCheck className="past-status-icon" />
                                                    ) : isExpired ? (
                                                        <LuClock className="past-status-icon" />
                                                    ) : (
                                                        <LuCircleX className="past-status-icon" />
                                                    )}
                                                    <span>
                                                        {isCompleted
                                                            ? "Completed"
                                                            : isExpired
                                                            ? "Expired"
                                                            : "Cancelled"}
                                                    </span>
                                                </span>
                                                {booking.created_at && (
                                                    <span className="past-meta-dot">
                                                        · {formatShortDate(booking.created_at)}
                                                    </span>
                                                )}
                                                <span className="past-meta-store">
                                                    {booking.store_name}
                                                </span>
                                            </div>

                                            <h3 className="past-product-name">
                                                {booking.product_name}
                                            </h3>

                                            <p className="past-product-details">
                                                {booking.product_edition
                                                    ? `${booking.product_edition} · `
                                                    : ""}
                                                #{booking.booking_code} ·{" "}
                                                <strong>{formatINR(totalPrice)}</strong>{" "}
                                                {isCompleted
                                                    ? `paid (${formatINR(booking.advance_paid)} advance applied)`
                                                    : `(${formatINR(booking.advance_paid)} refundable advance)`}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Right: Actions */}
                                    <div className="past-booking-actions">
                                        <button
                                            type="button"
                                            className="past-btn-details"
                                            onClick={() =>
                                                onViewDetails && onViewDetails(booking)
                                            }
                                        >
                                            View Details
                                        </button>
                                        <button
                                            type="button"
                                            className="past-btn-rebook"
                                            disabled={isRebooking || isOutOfStock}
                                            onClick={() => onRebook && onRebook(booking)}
                                        >
                                            <LuRotateCcw className="past-rebook-icon" />
                                            <span>
                                                {isRebooking
                                                    ? "Booking..."
                                                    : isOutOfStock
                                                    ? "Out of Stock"
                                                    : "Re-book"}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </section>
    );
}
