import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import RetailerNavbar from "../components/RetailerNavbar";
import PartnerStatsCards from "../components/PartnerStatsCards";
import LivePickupQueue from "../components/LivePickupQueue";
import LocalDemandRadar from "../components/LocalDemandRadar";
import LowStockAlerts from "../components/LowStockAlerts";
import QrScannerModal from "../Popups/QrScannerModal";
import ChatModal from "../Popups/ChatModal";
import { usePartnerStore } from "../context/PartnerStoreContext";
import { apiFetch } from "../utils/apiFetch";
import { onDataRefresh } from "../utils/refreshBus";

function formatINR(amount, showDecimals = false) {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: showDecimals ? 2 : 0,
        maximumFractionDigits: showDecimals ? 2 : 0,
    })}`;
}

function formatTimeLeft(remainingSeconds) {
    if (remainingSeconds === null || remainingSeconds === undefined) {
        return "No expiry";
    }
    if (remainingSeconds <= 0) {
        return "Expired";
    }
    const totalMinutes = Math.floor(remainingSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) {
        return `${hours}h ${minutes}m left`;
    }
    return `${Math.max(1, minutes)}m left`;
}

export default function PartnerDashboard({ theme, onToggleTheme }) {
    const navigate = useNavigate();
    const { activeStoreId, storesLoading } = usePartnerStore();

    const [stats, setStats] = useState(undefined);
    const [pickups, setPickups] = useState([]);
    const [demandInsights, setDemandInsights] = useState([]);
    const [stockAlerts, setStockAlerts] = useState([]);
    const [stockSummary, setStockSummary] = useState({
        totalListings: 0,
        inStockCount: 0,
    });
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [chatBooking, setChatBooking] = useState(null);
    const [unreadChatCounts, setUnreadChatCounts] = useState(() => {
        try {
            return JSON.parse(sessionStorage.getItem("shelvit-unread-chat-store") || "{}");
        } catch {
            return {};
        }
    });
    const [refreshKey, setRefreshKey] = useState(0);

    async function fetchDashboardData() {
        setLoading(true);
        setErrorMsg("");
        const qs = activeStoreId ? `?storeId=${activeStoreId}` : "";

        try {
            const [statsRes, pickupsRes, radarRes, alertsRes, requestsRes] =
                await Promise.all([
                    apiFetch(`/api/partner/stats${qs}`),
                    apiFetch(
                        `/api/partner/live-pickups${qs}`
                    ),
                    apiFetch(
                        `/api/partner/demand-radar${qs}`
                    ),
                    apiFetch(
                        `/api/partner/stock-alerts${qs}`
                    ),
                    apiFetch(
                        `/api/booking-requests/partner${qs}`
                    ),
                ]);

            let pendingCount = 0;
            if (requestsRes.ok) {
                const reqData = await requestsRes.json().catch(() => ({}));
                pendingCount = Number(reqData.count ?? reqData.bookingRequests?.length ?? 0);
            }

            if (!statsRes.ok) {
                const errData = await statsRes.json().catch(() => ({}));
                setErrorMsg(
                    errData.message || "Could not load store stats."
                );
            } else {
                const statsData = await statsRes.json();
                const s = statsData.stats || {};
                const trend = Number(s.revenueTrendPct || 0);
                const trendLabel =
                    s.yesterdayRevenue > 0
                        ? `${trend >= 0 ? "+" : ""}${trend}% vs yesterday`
                        : s.todayRevenue > 0
                        ? "+100% vs yesterday"
                        : "0% vs yesterday";

                setStats({
                    todayRevenue: formatINR(s.todayRevenue, true),
                    revenueTrend: trendLabel,
                    activePickups: s.activePickups ?? 0,
                    activePickupsNote: `${s.readyAtCounter ?? 0} ready at counter · ${s.todayBookingCount ?? 0} booked today`,
                    conversionRate: `${s.conversionRate ?? 0}%`,
                    conversionNote: `${s.completedPickups ?? 0} of ${s.totalBookings ?? 0} completed`,
                    pendingRequests: pendingCount,
                    pendingRequestsNote:
                        pendingCount > 0
                            ? "Click to accept or reject"
                            : "No pending requests",
                });
            }

            if (pickupsRes.ok) {
                const pickupsData = await pickupsRes.json();
                const formatted = (pickupsData.pickups || []).map((p) => {
                    const isReady = p.status === "ready_for_pickup";
                    return {
                        id: p.id,
                        bookingCode: p.bookingCode,
                        customerName: p.customerName,
                        status: p.status,
                        statusLabel: isReady
                            ? `${p.pickupSpot} · Ready`
                            : "Shelf Check Needed",
                        productName: p.productName,
                        sku: p.sku,
                        price: formatINR(p.price),
                        advancePaid: formatINR(p.advancePaid),
                        timeLeft: formatTimeLeft(p.remainingSeconds),
                        expiringSoon: Boolean(p.expiringSoon),
                        isExpired:
                            p.remainingSeconds !== null &&
                            p.remainingSeconds !== undefined &&
                            Number(p.remainingSeconds) <= 0,
                    };
                });
                setPickups(formatted);
            }

            if (radarRes.ok) {
                const radarData = await radarRes.json();
                setDemandInsights(radarData.insights || []);
            }

            if (alertsRes.ok) {
                const alertsData = await alertsRes.json();
                setStockAlerts(alertsData.lowStockItems || []);
                if (alertsData.summary) {
                    setStockSummary(alertsData.summary);
                }
            }
        } catch (error) {
            console.error("Error fetching partner dashboard data:", error);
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

    // Track unread chat messages from shoppers on the Partner Dashboard
    useEffect(() => {
        function syncUnreadFromStorage() {
            try {
                const stored = JSON.parse(
                    sessionStorage.getItem("shelvit-unread-chat-store") || "{}"
                );
                if (chatBooking?.id) {
                    delete stored[String(chatBooking.id)];
                    sessionStorage.setItem(
                        "shelvit-unread-chat-store",
                        JSON.stringify(stored)
                    );
                }
                setUnreadChatCounts(stored);
            } catch {
                // ignore storage errors
            }
        }

        function handleIncomingChat(event) {
            const payload = event.detail;
            if (!payload || payload.sender_role !== "user") return;
            const bId = String(payload.booking_id);
            if (!bId) return;

            if (chatBooking && String(chatBooking.id) === bId) {
                try {
                    const stored = JSON.parse(
                        sessionStorage.getItem("shelvit-unread-chat-store") || "{}"
                    );
                    if (stored[bId]) {
                        delete stored[bId];
                        sessionStorage.setItem(
                            "shelvit-unread-chat-store",
                            JSON.stringify(stored)
                        );
                    }
                } catch {
                    // ignore
                }
                return;
            }

            syncUnreadFromStorage();
        }

        syncUnreadFromStorage();
        window.addEventListener("shelvit-chat-message", handleIncomingChat);
        return () =>
            window.removeEventListener("shelvit-chat-message", handleIncomingChat);
    }, [chatBooking?.id]);

    useEffect(() => {
        if (storesLoading) return;
        fetchDashboardData();
    }, [activeStoreId, storesLoading, refreshKey]);

    return (
        <div>
            <RetailerNavbar theme={theme} onToggleTheme={onToggleTheme} />
            <main className="partner-dashboard-container">
                {errorMsg && (
                    <div
                        role="alert"
                        style={{
                            marginBottom: "16px",
                            padding: "10px 14px",
                            borderRadius: "10px",
                            backgroundColor: "rgba(239, 68, 68, 0.12)",
                            border: "1px solid rgba(239, 68, 68, 0.3)",
                            color: "#ef4444",
                            fontSize: "13px",
                            fontWeight: 500,
                        }}
                    >
                        {errorMsg}
                    </div>
                )}
                <PartnerStatsCards
                    stats={stats}
                    loading={loading}
                    onRequestsClick={() => navigate("/partner/requests")}
                />
                <div className="partner-main-grid">
                    <LivePickupQueue
                        items={pickups}
                        loading={loading}
                        unreadCounts={unreadChatCounts}
                        onChat={(item) => {
                            const key = String(item.id);
                            setUnreadChatCounts((prev) => {
                                const next = { ...prev };
                                delete next[key];
                                delete next[item.id];
                                try {
                                    sessionStorage.setItem(
                                        "shelvit-unread-chat-store",
                                        JSON.stringify(next)
                                    );
                                } catch {
                                    // ignore
                                }
                                return next;
                            });
                            setChatBooking(item);
                        }}
                        onAction={(item) => {
                            if (item.status === "ready_for_pickup") {
                                setIsScannerOpen(true);
                            } else {
                                navigate("/partner/pickups");
                            }
                        }}
                    />
                    <div className="partner-side-stack">
                        <LocalDemandRadar
                            insights={demandInsights}
                            loading={loading}
                        />
                        <LowStockAlerts
                            items={stockAlerts}
                            summary={stockSummary}
                            loading={loading}
                            onAction={(item) =>
                                navigate(
                                    `/partner/inventory?q=${encodeURIComponent(
                                        item.productName || ""
                                    )}`
                                )
                            }
                        />
                    </div>
                </div>
            </main>

            <QrScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onCompleted={fetchDashboardData}
            />

            <ChatModal
                isOpen={Boolean(chatBooking)}
                onClose={() => setChatBooking(null)}
                booking={chatBooking}
                role="store"
            />
        </div>
    );
}
