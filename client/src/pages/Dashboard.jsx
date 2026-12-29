import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import WelcomeHeader from "../components/WelcomeHeader";
import QuickSearch from "../components/QuickSearch";
import StatsOverview from "../components/StatsOverview";
import ActiveReservations from "../components/ActiveReservations";
import PriceRadar from "../components/PriceRadar";
import QrPassModal from "../Popups/QrPassModal";
import { apiFetch } from "../utils/apiFetch";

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
    const actions = isReady
        ? [
              { label: "Show QR Pass", icon: "qr", variant: "primary" },
              { label: "Directions", icon: "directions", variant: "secondary" },
              { label: "Extend (+2h)", icon: "extend", variant: "secondary" },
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

    return {
        id: booking.booking_code || booking.id,
        bookingId: booking.id,
        productUrl: booking.product_info_by_store || null,
        statusText: isReady
            ? "Ready for Pickup Now"
            : "Confirmed by Store · Stock Ready",
        statusType: isReady ? "ready" : "confirmed",
        expiryText: formatExpiry(
            booking.remaining_seconds,
            booking.expires_at,
            booking.created_at
        ),
        expiryType: isReady ? "warning" : "neutral",
        passCode: `BOOKING #${booking.booking_code}`,
        pickupSpot: booking.pickup_spot || "Front Counter",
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

    return {
        id: row.id,
        product_id: row.product_id,
        store_id: row.store_id,
        badgeText: row.badge_text || "Alert",
        badgeType: row.badge_type || "warning",
        metaText: row.store_name
            ? `${row.store_name}${row.distance_km ? ` (${row.distance_km} km)` : ""}`
            : "",
        productName: row.product_name,
        detailsText: row.details_text || "",
        stockNote: row.stock_note || "",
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
    const [radarAlerts, setRadarAlerts] = useState([]);
    const [savedStores, setSavedStores] = useState([]);
    const [qrBooking, setQrBooking] = useState(null);

    const { user: savedUser, isSignedIn } = useAuth();
    const userId = savedUser?.id;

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
            const [summaryRes, bookingsRes, radarRes, storesRes] =
                await Promise.all([
                    apiFetch(`/api/bookings/summary/${userId}`),
                    apiFetch(
                        `/api/bookings/getUserBookings/${userId}`
                    ),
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
    }, [isSignedIn, userId]);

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
                              }
                            : card
                    )
                );
            } catch (error) {
                console.error("Error extending booking:", error);
            }
            return;
        }

        if (action.icon === "external" && item.productUrl) {
            window.open(item.productUrl, "_blank", "noopener,noreferrer");
            return;
        }

        if (action.icon === "qr" || action.icon === "ticket") {
            setQrBooking(item);
        }
    }

    async function handleRadarBook(item) {
        if (!requireAuth()) return;
        if (!item.product_id) {
            navigate(
                `/search-products?q=${encodeURIComponent(item.productName || "")}`
            );
            return;
        }

        try {
            const response = await apiFetch(
                "/api/create-booking",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        product_id: item.product_id,
                        store_id: item.store_id,
                    }),
                }
            );

            const data = await response.json();
            if (!response.ok) {
                alert(data.error || "Could not book this item.");
                return;
            }

            alert(`Booked! Pass ID: ${data.booking.booking_code}`);
            loadDashboardData();
        } catch (error) {
            console.error("Error booking radar item:", error);
        }
    }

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
                products_count={radarAlerts.length}
                retailers_count={savedStores.length}
                city={savedUser?.city || "Nearby Area"}
            />
            <ActiveReservations
                reservations={activeReservations}
                onActionClick={handleBookingAction}
            />
            <PriceRadar
                watchlistCount={radarAlerts.length}
                alerts={radarAlerts.length > 0 ? radarAlerts : undefined}
                onManageWatchlist={() => requireAuth()}
                onItemAction={handleRadarBook}
            />
            <QrPassModal
                booking={qrBooking}
                onClose={() => setQrBooking(null)}
            />
        </div>
    );
}

export default Dashboard;
