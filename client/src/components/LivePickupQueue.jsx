import { useMemo, useState } from "react";
import { LuClipboardCheck, LuClock, LuQrCode, LuCheck, LuMessageSquare } from "react-icons/lu";
import "./LivePickupQueue.css";

export default function LivePickupQueue({
    items = [],
    loading = false,
    onAction,
    onChat,
    unreadCounts = {},
}) {
    const [activeFilter, setActiveFilter] = useState("all");

    const counts = useMemo(() => {
        const activeItems = items.filter((i) => !i.isExpired);
        return {
            all: activeItems.length,
            shelf_check: activeItems.filter(
                (i) => i.status === "shelf_check" || i.status === "pending"
            ).length,
            ready_for_pickup: activeItems.filter(
                (i) => i.status === "ready_for_pickup"
            ).length,
            expiring: activeItems.filter((i) => i.expiringSoon).length,
            expired: items.filter((i) => i.isExpired).length,
        };
    }, [items]);

    const filteredItems = useMemo(() => {
        if (activeFilter === "expired") {
            return items.filter((i) => i.isExpired);
        }
        const activeItems = items.filter((i) => !i.isExpired);
        if (activeFilter === "shelf_check") {
            return activeItems.filter(
                (i) => i.status === "shelf_check" || i.status === "pending"
            );
        }
        if (activeFilter === "ready_for_pickup") {
            return activeItems.filter((i) => i.status === "ready_for_pickup");
        }
        if (activeFilter === "expiring") {
            return activeItems.filter((i) => i.expiringSoon);
        }
        return activeItems;
    }, [items, activeFilter]);

    const filters = [
        { id: "all", label: `All Active (${counts.all})` },
        {
            id: "shelf_check",
            label: `Needs Shelf Check (${counts.shelf_check})`,
        },
        {
            id: "ready_for_pickup",
            label: `Ready at Counter (${counts.ready_for_pickup})`,
        },
        { id: "expiring", label: `Expiring Soon (${counts.expiring})` },
        { id: "expired", label: `Expired (${counts.expired})` },
    ];

    function handleActionClick(item) {
        if (onAction) {
            onAction(item);
        }
    }

    return (
        <section
            className="lpq-container"
            aria-label="Live Pickup Hold Queue"
        >
            {/* Header with Filter Pills */}
            <header className="lpq-header">
                <div className="lpq-title-group">
                    <LuClipboardCheck
                        className="lpq-header-icon"
                        aria-hidden="true"
                    />
                    <h2 className="lpq-title">Live Pickup Hold Queue</h2>
                </div>

                <div
                    className="lpq-filters"
                    role="tablist"
                    aria-label="Filter pickup queue"
                >
                    {filters.map((filter) => (
                        <button
                            key={filter.id}
                            type="button"
                            role="tab"
                            aria-selected={activeFilter === filter.id}
                            className={`lpq-filter-pill ${
                                activeFilter === filter.id ? "active" : ""
                            }`}
                            onClick={() => setActiveFilter(filter.id)}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Queue Items List */}
            <div className="lpq-list">
                {loading ? (
                    <div className="lpq-empty">
                        Loading live pickup bookings...
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="lpq-empty">
                        {items.length === 0
                            ? "No active pickup bookings for your store yet."
                            : "No pickup bookings match this filter right now."}
                    </div>
                ) : (
                    filteredItems.map((item) => {
                        const isReady = item.status === "ready_for_pickup";
                        return (
                            <article key={item.id} className="lpq-row">
                                <div className="lpq-row-info">
                                    <div className="lpq-row-meta">
                                        <span className="lpq-booking-code">
                                            #{item.bookingCode} ·{" "}
                                            {item.customerName}
                                        </span>
                                        <span
                                            className={`lpq-status-pill ${
                                                isReady ? "ready" : "pending"
                                            }`}
                                        >
                                            <span
                                                className="lpq-status-dot"
                                                aria-hidden="true"
                                            />
                                            {item.statusLabel}
                                        </span>
                                    </div>

                                    <h3 className="lpq-product-name">
                                        {item.productName}
                                    </h3>

                                    <p className="lpq-product-sub">
                                        <span>SKU: {item.sku}</span>
                                        <span className="lpq-sep">•</span>
                                        <span className="lpq-price-info">
                                            {item.price} · {item.advancePaid}{" "}
                                            Advance Paid
                                        </span>
                                    </p>
                                </div>

                                <div className="lpq-row-actions">
                                    <span
                                        className={`lpq-time ${
                                            item.expiringSoon ? "urgent" : ""
                                        }`}
                                    >
                                        <LuClock aria-hidden="true" />
                                        {item.timeLeft}
                                    </span>

                                    {onChat && (() => {
                                        const unread = Number(
                                            unreadCounts[String(item.id)] ??
                                                unreadCounts[item.id] ??
                                                0
                                        );
                                        return (
                                            <button
                                                type="button"
                                                className="lpq-action-btn secondary lpq-chat-btn"
                                                onClick={() => onChat(item)}
                                                aria-label={`Chat with ${item.customerName}${unread > 0 ? `, ${unread} unread messages` : ""}`}
                                            >
                                                <LuMessageSquare aria-hidden="true" />
                                                <span>Chat</span>
                                                {unread > 0 && (
                                                    <span className="chat-unread-badge" aria-hidden="true">
                                                        {unread > 9 ? "9+" : unread}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })()}

                                    <button
                                        type="button"
                                        className={`lpq-action-btn ${
                                            isReady ? "primary" : "secondary"
                                        }`}
                                        onClick={() => handleActionClick(item)}
                                    >
                                        {isReady ? (
                                            <>
                                                <LuQrCode aria-hidden="true" />
                                                <span>
                                                    Complete QR Handoff
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <LuCheck aria-hidden="true" />
                                                <span>
                                                    Verify &amp; Assign Bay
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </article>
                        );
                    })
                )}
            </div>
        </section>
    );
}
