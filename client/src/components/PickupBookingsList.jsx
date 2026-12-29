import {
    LuClock,
    LuQrCode,
    LuCheck,
    LuCircleCheck,
    LuTriangleAlert,
} from "react-icons/lu";
import "./PickupBookingsList.css";

function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatTimeLeft(remainingSeconds, isCompleted, isCancelled) {
    if (isCompleted) return "Picked Up";
    if (isCancelled) return "Cancelled";
    if (remainingSeconds === null || remainingSeconds === undefined) {
        return "No expiry";
    }
    if (remainingSeconds <= 0) return "Expired";

    const totalMinutes = Math.floor(remainingSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}m left`;
    return `${Math.max(1, minutes)}m left`;
}

export default function PickupBookingsList({
    bookings = [],
    loading = false,
    onAction,
}) {
    if (loading) {
        return (
            <section className="pbl-list">
                <div className="pbl-empty">Loading store bookings...</div>
            </section>
        );
    }

    if (bookings.length === 0) {
        return (
            <section className="pbl-list">
                <div className="pbl-empty">
                    No bookings match this search or filter right now.
                </div>
            </section>
        );
    }

    return (
        <section className="pbl-list" aria-label="Pickup Bookings List">
            {bookings.map((b) => {
                const isReady = b.status === "ready_for_pickup" && b.isActive;
                const isNeedsCheck =
                    (b.status === "pending" || b.status === "shelf_check") &&
                    b.isActive;
                const hasAssignedBay = /(?:bay|shelf|tray)\s*#?\s*0?\d+/i.test(
                    b.pickupSpot || ""
                );

                let pillClass = "ready";
                let pillLabel = `${b.pickupSpot} · Ready`;
                if (b.isCompleted) {
                    pillClass = "completed";
                    pillLabel = "Picked Up";
                } else if (b.isCancelled) {
                    pillClass = "closed";
                    pillLabel = "Cancelled";
                } else if (b.isExpired) {
                    pillClass = "closed";
                    pillLabel = "Expired";
                } else if (isNeedsCheck) {
                    pillClass = "pending";
                    pillLabel = "Needs Check";
                }

                const timeText = formatTimeLeft(
                    b.remainingSeconds,
                    b.isCompleted,
                    b.isCancelled
                );

                return (
                    <article key={b.id} className="pbl-card">
                        {/* Top Row: Code + Customer + Status Pill | Time */}
                        <div className="pbl-top">
                            <div className="pbl-meta">
                                <span className="pbl-code">
                                    #{b.bookingCode} · {b.customerName}
                                </span>
                                <span className={`pbl-pill ${pillClass}`}>
                                    <span
                                        className="pbl-pill-dot"
                                        aria-hidden="true"
                                    />
                                    {pillLabel}
                                </span>
                            </div>

                            <span
                                className={`pbl-time ${
                                    b.expiringSoon ? "urgent" : ""
                                } ${
                                    b.isCompleted || b.isExpired || b.isCancelled
                                        ? "muted"
                                        : ""
                                }`}
                            >
                                {b.expiringSoon ? (
                                    <LuTriangleAlert aria-hidden="true" />
                                ) : b.isCompleted ? (
                                    <LuCircleCheck aria-hidden="true" />
                                ) : (
                                    <LuClock aria-hidden="true" />
                                )}
                                {timeText}
                            </span>
                        </div>

                        {/* Middle Row: Product + Model | Price + Advance */}
                        <div className="pbl-middle">
                            <div className="pbl-prod">
                                <h3 className="pbl-prod-name">
                                    {b.productName}
                                </h3>
                                <p className="pbl-prod-sub">
                                    Model: {b.sku}
                                    {b.productEdition
                                        ? ` · ${b.productEdition}`
                                        : ""}
                                </p>
                            </div>

                            <div className="pbl-price-wrap">
                                <span className="pbl-price">
                                    {formatINR(b.price)}
                                </span>
                                <span className="pbl-sep">·</span>
                                <span className="pbl-advance">
                                    {formatINR(b.advancePaid)} Advance Held
                                </span>
                            </div>
                        </div>

                        {/* Bottom Action Row */}
                        {(isReady || isNeedsCheck) && (
                            <div className="pbl-actions">
                                {isReady ? (
                                    <>
                                        {!hasAssignedBay && (
                                            <button
                                                type="button"
                                                className="pbl-btn pbl-btn-outline"
                                                onClick={() =>
                                                    onAction &&
                                                    onAction("verify", b)
                                                }
                                            >
                                                <LuCheck aria-hidden="true" />
                                                <span>Assign Bay</span>
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="pbl-btn pbl-btn-outline"
                                            onClick={() =>
                                                onAction &&
                                                onAction("extend", b)
                                            }
                                        >
                                            <LuClock aria-hidden="true" />
                                            <span>Extend (+2h)</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="pbl-btn-danger-link"
                                            onClick={() =>
                                                onAction &&
                                                onAction("release", b)
                                            }
                                        >
                                            Release
                                        </button>
                                        <button
                                            type="button"
                                            className="pbl-btn pbl-btn-primary"
                                            onClick={() =>
                                                onAction &&
                                                onAction("scan", b)
                                            }
                                        >
                                            <LuQrCode aria-hidden="true" />
                                            <span>Scan &amp; Complete</span>
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            className="pbl-btn-danger-link"
                                            onClick={() =>
                                                onAction &&
                                                onAction("out_of_stock", b)
                                            }
                                        >
                                            Mark Out of Stock
                                        </button>
                                        <button
                                            type="button"
                                            className="pbl-btn pbl-btn-outline"
                                            onClick={() =>
                                                onAction &&
                                                onAction("verify", b)
                                            }
                                        >
                                            <LuCheck aria-hidden="true" />
                                            <span>Verify &amp; Assign Counter</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </article>
                );
            })}
        </section>
    );
}
