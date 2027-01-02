import { useEffect, useState } from "react";
import {
    LuInbox,
    LuCheck,
    LuX,
    LuPackage,
    LuClock,
    LuUser,
    LuStore,
} from "react-icons/lu";
import RetailerNavbar from "../components/RetailerNavbar";
import { usePartnerStore } from "../context/PartnerStoreContext";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh, onDataRefresh } from "../utils/refreshBus";
import "./PartnerRequests.css";

function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatTimeAgo(dateValue) {
    if (!dateValue) return "";
    const diffMs = Date.now() - new Date(dateValue).getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

export default function PartnerRequests({ theme, onToggleTheme }) {
    const { activeStoreId, storesLoading } = usePartnerStore();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [feedback, setFeedback] = useState("");
    const [actingId, setActingId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    async function fetchRequests() {
        setLoading(true);
        setErrorMsg("");
        const qs = activeStoreId ? `?storeId=${activeStoreId}` : "";

        try {
            const res = await apiFetch(`/api/booking-requests/partner${qs}`);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setErrorMsg(data.message || "Could not load booking requests.");
                return;
            }
            setRequests(data.bookingRequests || []);
        } catch (err) {
            console.error("Error loading booking requests:", err);
            setErrorMsg(
                "Server is temporarily unavailable. Please try again in a moment."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        return onDataRefresh(() => setRefreshKey((k) => k + 1));
    }, []);

    useEffect(() => {
        if (storesLoading) return;
        fetchRequests();
    }, [activeStoreId, storesLoading, refreshKey]);

    async function handleRespond(requestItem, action, reason = "") {
        setActingId(requestItem.id);
        setErrorMsg("");
        setFeedback("");

        try {
            const res = await apiFetch(
                `/api/booking-requests/${requestItem.id}/respond`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action,
                        reason: reason || undefined,
                    }),
                }
            );
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setErrorMsg(data.message || "Could not update request.");
                return;
            }

            setFeedback(
                data.message ||
                    (action === "accept"
                        ? "Booking request accepted!"
                        : "Booking request rejected.")
            );
            setRequests((prev) => prev.filter((r) => r.id !== requestItem.id));
            emitDataRefresh();
        } catch (err) {
            console.error("Error responding to request:", err);
            setErrorMsg(
                "Server is temporarily unavailable. Please try again in a moment."
            );
        } finally {
            setActingId(null);
        }
    }

    return (
        <div>
            <RetailerNavbar theme={theme} onToggleTheme={onToggleTheme} />
            <main className="preq-page">
                <header className="preq-header">
                    <div>
                        <div className="preq-title-row">
                            <LuInbox className="preq-header-icon" />
                            <h1 className="preq-title">Booking Requests</h1>
                            <span className="preq-count-pill">
                                {requests.length} Pending
                            </span>
                        </div>
                        <p className="preq-subtitle">
                            Verify physical shelf stock before accepting a customer hold request.
                        </p>
                    </div>
                </header>

                {errorMsg && (
                    <div role="alert" className="preq-alert preq-alert-error">
                        {errorMsg}
                    </div>
                )}

                {feedback && (
                    <div role="status" className="preq-alert preq-alert-success">
                        {feedback}
                    </div>
                )}

                {loading ? (
                    <div className="preq-empty-card">
                        <p>Loading pending booking requests...</p>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="preq-empty-card">
                        <LuInbox className="preq-empty-icon" />
                        <h2>All caught up!</h2>
                        <p>No pending booking requests for your store right now.</p>
                    </div>
                ) : (
                    <div className="preq-list">
                        {requests.map((req) => {
                            const isBusy = actingId === req.id;
                            const isOutOfStock = Number(req.stock_count || 0) <= 0;

                            return (
                                <article key={req.id} className="preq-card">
                                    <div className="preq-card-left">
                                        <div className="preq-thumb">
                                            {req.product_image ? (
                                                <img
                                                    src={req.product_image}
                                                    alt={req.product_name}
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <LuPackage />
                                            )}
                                        </div>

                                        <div className="preq-info">
                                            <div className="preq-meta-row">
                                                <span className="preq-customer">
                                                    <LuUser aria-hidden="true" />
                                                    {req.customer_name || "Customer"}
                                                </span>
                                                <span className="preq-dot">·</span>
                                                <span className="preq-time">
                                                    <LuClock aria-hidden="true" />
                                                    {formatTimeAgo(req.created_at)}
                                                </span>
                                                <span
                                                    className={`preq-stock-badge ${
                                                        isOutOfStock ? "out" : "in"
                                                    }`}
                                                >
                                                    {isOutOfStock
                                                        ? "0 Left in Stock"
                                                        : `${req.stock_count} in stock`}
                                                </span>
                                            </div>

                                            <h3 className="preq-product-name">
                                                {req.product_name || "Product"}
                                            </h3>

                                            <p className="preq-product-sub">
                                                <LuStore aria-hidden="true" />
                                                <span>{req.store_name}</span>
                                                <span className="preq-dot">·</span>
                                                <span>{formatINR(req.price)}</span>
                                                <span className="preq-dot">·</span>
                                                <span>
                                                    {formatINR(req.advance_amount)} Advance
                                                </span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="preq-actions">
                                        <button
                                            type="button"
                                            className="preq-btn preq-btn-reject"
                                            disabled={isBusy}
                                            onClick={() =>
                                                handleRespond(
                                                    req,
                                                    "reject",
                                                    "Sold out on shelf"
                                                )
                                            }
                                        >
                                            <LuX aria-hidden="true" />
                                            <span>Reject</span>
                                        </button>

                                        <button
                                            type="button"
                                            className="preq-btn preq-btn-accept"
                                            disabled={isBusy || isOutOfStock}
                                            onClick={() => handleRespond(req, "accept")}
                                        >
                                            <LuCheck aria-hidden="true" />
                                            <span>
                                                {isBusy
                                                    ? "Updating..."
                                                    : isOutOfStock
                                                    ? "Out of Stock"
                                                    : "Accept & Reserve"}
                                            </span>
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
