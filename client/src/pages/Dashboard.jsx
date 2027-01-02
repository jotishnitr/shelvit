import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import WelcomeHeader from "../components/WelcomeHeader";
import QuickSearch from "../components/QuickSearch";
import StatsOverview from "../components/StatsOverview";
import ActiveReservations from "../components/ActiveReservations";
import PriceRadar from "../components/PriceRadar";
import PastBookings from "../components/PastBookings";
import QrPassModal from "../Popups/QrPassModal";
import SavedBagModal from "../Popups/SavedBagModal";
import ChatModal from "../Popups/ChatModal";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh, onDataRefresh } from "../utils/refreshBus";

function formatExpiry(remainingSeconds, expiresAt, createdAt) {
    let totalSeconds =
        typeof remainingSeconds === "number" ? remainingSeconds : null;

    if (totalSeconds === null && expiresAt) {
        const startTime = createdAt ? new Date(createdAt).getTime() : Date.now();
        totalSeconds = Math.floor((new Date(expiresAt).getTime() - startTime) / 1000);
    }

    if (totalSeconds === null) return "Active";
    if (totalSeconds <= 0) return "Expired";

    const totalMinutes = Math.floor(totalSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours >= 24) {
        const days = Math.floor(hours / 24);
        return `Expires in ${days}d ${hours % 24}h`;
    }
    return `Expires in ${hours}h ${minutes}m`;
}

function formatINR(amount) {
    if (amount == null) return "";
    return "₹" + Number(amount).toLocaleString("en-IN");
}

function mapBookingToCard(booking) {
    const isReady = booking.status === "ready_for_pickup";
    const isShelfCheck = booking.status === "shelf_check";
    const canCustomerExtend = Number(booking.extended_count || 0) < 1;
    const actions = isReady
        ? [
              { label: "Show QR Pass", icon: "qr", variant: "primary" },
              { label: "Directions", icon: "directions", variant: "secondary" },
              ...(canCustomerExtend
                  ? [{ label: "Extend (+2h)", icon: "extend", variant: "secondary" }]
                  : []),
          ]
        : [
              { label: "View Booking Details", icon: "ticket", variant: "primary" },
              { label: "Directions", icon: "directions", variant: "secondary" },
          ];

    if (booking.product_info_by_store) {
        actions.push({
            label: "Store Page",
            icon: "external",
            variant: "secondary",
        });
    }

    actions.push({
        label: "Chat Store",
        icon: "chat",
        variant: "secondary",
    });

    actions.push({
        label: "Cancel",
        icon: "delete",
        variant: "danger",
    });

    return {
        id: booking.booking_code || booking.id,
        bookingId: booking.id,
        productUrl: booking.product_info_by_store || null,
        statusText: isReady
            ? "Ready for Pickup Now"
            : isShelfCheck
            ? "Waiting for Store · Shelf Check"
            : "Confirmed by Store · Stock Ready",
        statusType: isReady ? "ready" : "confirmed",
        expiryText: formatExpiry(
            booking.remaining_seconds,
            booking.expires_at,
            booking.created_at
        ),
        expiryType: isReady ? "warning" : "neutral",
        passCode: `BOOKING #${booking.booking_code}`,
        pickupSpot: booking.pickup_spot || (isShelfCheck ? "Checking Shelf" : "Front Counter"),
        pickupSpotStyle: isReady ? "pill" : "text",
        productName: booking.product_name,
        productEdition: booking.product_edition || "",
        productImage: booking.product_image || "",
        fallbackType: booking.product_name?.toLowerCase().includes("camera")
            ? "camera"
            : "headphones",
        storeName: booking.store_name,
        storeDistance: booking.store_distance || "",
        storeAddress: booking.store_address || "",
        advanceLabel: "Advance Paid",
        advanceValue: `₹${Number(booking.advance_paid).toFixed(2)} ${
            isReady ? "(Refundable)" : "(Protected)"
        }`,
        balanceLabel: isReady ? "Pay at Store" : "Balance at Store",
        balancePrice: formatINR(booking.balance_due),
        originalPrice: booking.mrp ? `${formatINR(booking.mrp)} MRP` : null,
        priceTagNote: booking.mrp ? null : "Best Price Assured",
        actions,
    };
}

function mapRadarToCard(row) {
    const nameLower = (row.product_name || "").toLowerCase();
    const fallbackIcon = nameLower.includes("camera") || nameLower.includes("lens")
        ? "camera"
        : nameLower.includes("headphone") || nameLower.includes("airpod")
        ? "headphones"
        : "speaker";

    const hasLiveStock =
        row.stock_count !== null && row.stock_count !== undefined;
    const liveStockCount = hasLiveStock ? Number(row.stock_count) : null;
    const stockNote = hasLiveStock
        ? liveStockCount <= 0
            ? "Out of Stock"
            : liveStockCount <= 2
            ? `${liveStockCount} Left`
            : `${liveStockCount} In Stock`
        : row.stock_note || "";

    return {
        id: row.id,
        product_id: row.product_id,
        store_id: row.store_id,
        store_name: row.store_name || "",
        inventory_id: row.inventory_id,
        stock_count: liveStockCount,
        badgeText: row.badge_text || "Alert",
        badgeType: row.badge_type || "warning",
        metaText: row.store_name
            ? `${row.store_name}${row.distance_km ? ` (${row.distance_km} km)` : ""}`
            : "",
        productName: row.product_name,
        detailsText: row.details_text || "",
        stockNote,
        buttonText:
            row.badge_type === "warning"
                ? "Book Now (₹250 advance)"
                : row.badge_type === "teal"
                ? "Book Item"
                : "View Stores",
        buttonType:
            row.badge_type === "warning"
                ? "primary"
                : row.badge_type === "teal"
                ? "secondary"
                : "outline-arrow",
        image: row.image_url || "",
        fallbackIcon,
    };
}

function Dashboard({ onQuickSearch }) {
    const navigate = useNavigate();
    const [summary, setSummary] = useState({
        bookings_count: 0,
        total_advance_paid: "0.00",
        expiring_soon_count: 0,
    });
    const [activeReservations, setActiveReservations] = useState([]);
    const [pastBookings, setPastBookings] = useState([]);
    const [radarAlerts, setRadarAlerts] = useState([]);
    const [savedStores, setSavedStores] = useState([]);
    const [qrBooking, setQrBooking] = useState(null);
    const [chatBooking, setChatBooking] = useState(null);
    const [unreadChatCounts, setUnreadChatCounts] = useState({});
    const [isSavedStoresOpen, setIsSavedStoresOpen] = useState(false);
    const [deletingBookingId, setDeletingBookingId] = useState(null);
    const [rebookingId, setRebookingId] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const { user: savedUser, isSignedIn } = useAuth();
    const userId = savedUser?.id;

    useEffect(() => {
        return onDataRefresh(() => setRefreshKey((k) => k + 1));
    }, []);

    async function fetchUnreadChats() {
        if (!isSignedIn || !userId) return;
        try {
            const res = await apiFetch("/api/chat/unread?role=user");
            if (!res.ok) return;
            const counts = await res.json();
            if (chatBooking?.bookingId) {
                delete counts[String(chatBooking.bookingId)];
                delete counts[chatBooking.bookingId];
            }
            setUnreadChatCounts(counts || {});
        } catch {
            // ignore transient errors
        }
    }

    // Load unread chat counts from DB on mount, page switch, and incoming WebSocket message
    useEffect(() => {
        fetchUnreadChats();

        function handleIncomingChat() {
            fetchUnreadChats();
        }

        window.addEventListener("shelvit-chat-message", handleIncomingChat);
        return () =>
            window.removeEventListener("shelvit-chat-message", handleIncomingChat);
    }, [isSignedIn, userId, chatBooking?.bookingId, refreshKey]);

    function requireAuth() {
        if (!isSignedIn) {
            navigate("/login");
            return false;
        }
        return true;
    }

    async function loadDashboardData() {
        if (!isSignedIn || !userId) return;
        try {
            const [summaryRes, bookingsRes, pastRes, radarRes, storesRes] =
                await Promise.all([
                    apiFetch(`/api/bookings/summary/${userId}`),
                    apiFetch(
                        `/api/bookings/getUserBookings/${userId}`
                    ),
                    apiFetch(`/api/bookings/past/${userId}`),
                    apiFetch(`/api/radar/${userId}`),
                    apiFetch(`/api/saved-stores/${userId}`),
                ]);

            if (summaryRes.ok) {
                setSummary(await summaryRes.json());
            }
            if (bookingsRes.ok) {
                const bookingsData = await bookingsRes.json();
                setActiveReservations(bookingsData.map(mapBookingToCard));
            }
            if (pastRes.ok) {
                setPastBookings(await pastRes.json());
            }
            if (radarRes.ok) {
                const radarData = await radarRes.json();
                setRadarAlerts(radarData.map(mapRadarToCard));
            }
            if (storesRes.ok) {
                setSavedStores(await storesRes.json());
            }
        } catch (error) {
            console.error("Error loading dashboard data:", error);
        }
    }

    useEffect(() => {
        loadDashboardData();
    }, [isSignedIn, userId, refreshKey]);

    async function handleBookingAction(item, action) {
        if (!requireAuth()) return;

        if (action.icon === "directions") {
            const destination = [item.storeName, item.storeAddress]
                .filter(Boolean)
                .join(", ");
            if (!destination) return;
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                destination
            )}`;
            window.open(mapsUrl, "_blank", "noopener,noreferrer");
            return;
        }

        if (action.icon === "extend") {
            try {
                const response = await apiFetch(
                    `/api/bookings/${item.bookingId}/extend`,
                    { method: "PATCH" }
                );
                if (!response.ok) {
                    const errData = await response.json();
                    alert(errData.error || "Could not extend booking.");
                    return;
                }
                const updated = await response.json();
                setActiveReservations((prev) =>
                    prev.map((card) =>
                        card.bookingId === item.bookingId
                            ? {
                                  ...card,
                                  expiryText: formatExpiry(
                                      updated.remaining_seconds,
                                      updated.expires_at,
                                      updated.created_at
                                  ),
                                  actions: card.actions.filter(
                                      (a) => a.icon !== "extend"
                                  ),
                              }
                            : card
                    )
                );
                emitDataRefresh();
            } catch (error) {
                console.error("Error extending booking:", error);
            }
            return;
        }

        if (action.icon === "external" && item.productUrl) {
            window.open(item.productUrl, "_blank", "noopener,noreferrer");
            return;
        }

        if (action.icon === "delete") {
            const confirmed = window.confirm(
                `Cancel booking ${item.passCode} for ${item.productName}?`
            );
            if (!confirmed) return;

            setDeletingBookingId(item.bookingId);
            try {
                const response = await apiFetch(
                    `/api/bookings/${item.bookingId}`,
                    { method: "DELETE" }
                );
                if (!response.ok) {
                    let errMessage = "Could not cancel booking.";
                    try {
                        const errData = await response.json();
                        errMessage = errData.error || errData.message || errMessage;
                    } catch {
                        // ignore non-JSON error body
                    }
                    alert(errMessage);
                    return;
                }
                emitDataRefresh();
            } catch (error) {
                console.error("Error cancelling booking:", error);
                alert("Server is temporarily unavailable. Please try again in a moment.");
            } finally {
                setDeletingBookingId(null);
            }
            return;
        }

        if (action.icon === "chat") {
            setUnreadChatCounts((prev) => {
                if (!prev[item.bookingId]) return prev;
                const next = { ...prev };
                delete next[item.bookingId];
                return next;
            });
            setChatBooking(item);
            return;
        }

        if (action.icon === "qr" || action.icon === "ticket") {
            setQrBooking(item);
        }
    }

    async function handleRadarBook(item) {
        if (!requireAuth()) return false;
        if (!item.inventory_id && !(item.store_id && item.product_id)) {
            navigate(
                `/search-products?q=${encodeURIComponent(item.productName || "")}`
            );
            return false;
        }

        try {
            const response = await apiFetch(
                "/api/booking-requests",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        store_inventory_id: item.inventory_id || undefined,
                        product_id: item.product_id || undefined,
                        store_id: item.store_id || undefined,
                    }),
                }
            );

            const data = await response.json();
            if (!response.ok) {
                alert(data.message || data.error || "Could not send booking request.");
                return false;
            }

            alert("Booking request sent! Waiting for the storekeeper to confirm shelf stock.");
            emitDataRefresh();
            return true;
        } catch (error) {
            console.error("Error booking radar item:", error);
            alert("Server is temporarily unavailable. Please try again in a moment.");
            return false;
        }
    }

    function handleViewPastDetails(booking) {
        if (!requireAuth()) return;
        const isCompleted =
            ["completed", "done"].includes((booking.status || "").toLowerCase());
        setQrBooking({
            id: booking.booking_code || booking.id,
            bookingId: booking.id,
            passCode: `BOOKING #${booking.booking_code}`,
            productName: booking.product_name,
            productEdition: booking.product_edition || "",
            storeName: booking.store_name,
            storeAddress: booking.store_address || "",
            pickupSpot: isCompleted ? "Completed" : "Cancelled",
            advanceValue: `₹${Number(booking.advance_paid || 0).toFixed(2)}`,
            balancePrice: formatINR(booking.balance_due),
        });
    }

    async function handleRebookPastBooking(booking) {
        if (!requireAuth()) return;
        if (!booking.inventory_id && !(booking.store_id && booking.product_id)) {
            navigate(
                `/search-products?q=${encodeURIComponent(booking.product_name || "")}`
            );
            return;
        }

        setRebookingId(booking.id);
        try {
            const response = await apiFetch("/api/booking-requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    store_inventory_id: booking.inventory_id || undefined,
                    store_id: booking.store_id || undefined,
                    product_id: booking.product_id || undefined,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                alert(data.message || data.error || "Could not send booking request.");
                return;
            }
            alert("Re-book request sent! Waiting for the storekeeper to confirm shelf stock.");
            emitDataRefresh();
        } catch (error) {
            console.error("Error re-booking item:", error);
            alert("Server is temporarily unavailable. Please try again in a moment.");
        } finally {
            setRebookingId(null);
        }
    }

    const savedStoreIds = new Set(savedStores.map((s) => Number(s.store_id)));
    const savedStoreNames = new Set(
        savedStores.map((s) => (s.name || "").trim().toLowerCase()).filter(Boolean)
    );
    const filteredRadarAlerts = radarAlerts.filter((alert) => {
        if (alert.store_id && savedStoreIds.has(Number(alert.store_id))) {
            return true;
        }
        const alertStoreName = (alert.store_name || "").trim().toLowerCase();
        return alertStoreName ? savedStoreNames.has(alertStoreName) : false;
    });

    return (
        <div>
            <WelcomeHeader
                userName={savedUser?.name || "User"}
                city={savedUser?.city || "Your City"}
                focusAreas={savedUser?.address || "nearby verified stores"}
            />
            <QuickSearch onSearch={onQuickSearch} />
            <StatsOverview
                holds_count={summary.bookings_count}
                holds_deposits_escrowed={summary.total_advance_paid}
                products_count={filteredRadarAlerts.length}
                retailers_count={savedStores.length}
                city={savedUser?.city || "Nearby Area"}
            />
            <ActiveReservations
                reservations={activeReservations}
                onActionClick={handleBookingAction}
                deletingId={deletingBookingId}
                unreadChatCounts={unreadChatCounts}
            />
            <PriceRadar
                watchlistCount={filteredRadarAlerts.length}
                alerts={filteredRadarAlerts}
                onManageWatchlist={() => {
                    if (!requireAuth()) return;
                    setIsSavedStoresOpen(true);
                }}
                onItemAction={handleRadarBook}
            />
            <PastBookings
                bookings={pastBookings}
                onViewDetails={handleViewPastDetails}
                onRebook={handleRebookPastBooking}
                rebookingId={rebookingId}
            />
            <QrPassModal
                booking={qrBooking}
                onClose={() => setQrBooking(null)}
            />
            <SavedBagModal
                isOpen={isSavedStoresOpen}
                onClose={() => setIsSavedStoresOpen(false)}
                userId={userId}
                initialTab="stores"
            />
            <ChatModal
                isOpen={Boolean(chatBooking)}
                onClose={() => setChatBooking(null)}
                booking={chatBooking}
                currentUser={savedUser}
                role="user"
            />
        </div>
    );
}

export default Dashboard;
