import { useEffect, useMemo, useState } from "react";
import RetailerNavbar from "../components/RetailerNavbar";
import PickupStatsHeader from "../components/PickupStatsHeader";
import PickupSearchBar from "../components/PickupSearchBar";
import PickupBookingsList from "../components/PickupBookingsList";
import CounterBayStatus from "../components/CounterBayStatus";
import QrScannerModal from "../Popups/QrScannerModal";
import { usePartnerStore } from "../context/PartnerStoreContext";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh, onDataRefresh } from "../utils/refreshBus";

function formatINR(amount, showDecimals = false) {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: showDecimals ? 2 : 0,
        maximumFractionDigits: showDecimals ? 2 : 0,
    })}`;
}

export default function PartnerPickups({ theme, onToggleTheme }) {
    const { activeStoreId, storesLoading } = usePartnerStore();

    const [stats, setStats] = useState(undefined);
    const [bookings, setBookings] = useState([]);
    const [loadingStats, setLoadingStats] = useState(true);
    const [loadingBookings, setLoadingBookings] = useState(true);

    const [searchQuery, setSearchQuery] = useState("");
    const [activeFilter, setActiveFilter] = useState("active");
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const qs = activeStoreId ? `?storeId=${activeStoreId}` : "";

    async function loadPickupStats() {
        setLoadingStats(true);
        try {
            const response = await apiFetch(
                `/api/partner/pickup-stats${qs}`
            );
            if (!response.ok) return;

            const data = await response.json();
            setStats({
                activeBookings: data.activeBookings ?? 0,
                activeNote: `${data.readyAtCounter ?? 0} ready at counter · ${data.awaitingCheck ?? 0} awaiting check`,
                expiringSoon: data.expiringSoon ?? 0,
                expiringNote: "Auto-released if customer doesn't arrive",
                completedToday: data.completedToday ?? 0,
                completedNote: `${formatINR(data.settledToday)} settled today`,
                advanceProtected: formatINR(data.advanceHeld, true),
                advanceNote: "Deposits held on active bookings",
            });
        } catch (error) {
            console.error("Error loading pickup stats:", error);
        } finally {
            setLoadingStats(false);
        }
    }

    async function loadBookings() {
        setLoadingBookings(true);
        try {
            const response = await apiFetch(
                `/api/partner/bookings${qs}`
            );
            if (!response.ok) return;

            const data = await response.json();
            setBookings(data.bookings || []);
        } catch (error) {
            console.error("Error loading bookings:", error);
        } finally {
            setLoadingBookings(false);
        }
    }

    useEffect(() => {
        return onDataRefresh(() => setRefreshKey((k) => k + 1));
    }, []);

    useEffect(() => {
        if (storesLoading) return;
        loadPickupStats();
        loadBookings();
    }, [activeStoreId, storesLoading, refreshKey]);

    // Find the first free Counter Bay (#01 to #06) based on live bookings
    function findNextFreeBay() {
        const used = new Set();
        bookings.forEach((b) => {
            if (!b.isActive) return;
            const match = String(b.pickupSpot || "").match(
                /(?:bay|shelf|tray)\s*#?\s*0?(\d+)/i
            );
            if (match) used.add(Number(match[1]));
        });
        for (let i = 1; i <= 6; i++) {
            if (!used.has(i)) {
                return `Counter Bay #${String(i).padStart(2, "0")}`;
            }
        }
        return "Front Counter";
    }

    async function handleBookingAction(action, booking) {
        if (action === "scan") {
            setIsScannerOpen(true);
            return;
        }
        try {
            if (action === "verify") {
                const nextBay = findNextFreeBay();
                const response = await apiFetch(
                    `/api/partner/bookings/${booking.id}/assign-bay`,
                    {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ pickupSpot: nextBay }),
                    }
                );
                if (!response.ok) return;
                emitDataRefresh();
                return;
            }

            if (action === "extend") {
                const response = await apiFetch(
                    `/api/partner/bookings/${booking.id}/extend`,
                    { method: "PATCH" }
                );
                if (!response.ok) return;
                emitDataRefresh();
                return;
            }

            if (action === "release") {
                const confirmed = window.confirm(
                    `Release booking #${booking.bookingCode} for ${booking.productName}? This will cancel the hold and add +1 back to stock.`
                );
                if (!confirmed) return;

                const response = await apiFetch(
                    `/api/partner/bookings/${booking.id}/release`,
                    { method: "PATCH" }
                );
                if (!response.ok) return;
                emitDataRefresh();
            }
        } catch (error) {
            console.error(`Error handling ${action} action:`, error);
        }
    }

    // Live filter pill counts
    const counts = useMemo(() => {
        return {
            active: bookings.filter((b) => b.isActive).length,
            needs_check: bookings.filter(
                (b) =>
                    b.isActive &&
                    (b.status === "pending" || b.status === "shelf_check")
            ).length,
            ready: bookings.filter(
                (b) => b.isActive && b.status === "ready_for_pickup"
            ).length,
            expiring: bookings.filter((b) => b.isActive && b.expiringSoon)
                .length,
            closed: bookings.filter(
                (b) => b.isCompleted || b.isExpired || b.isCancelled
            ).length,
        };
    }, [bookings]);

    // Filter results by search text & active pill
    const filteredBookings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return bookings.filter((b) => {
            const matchesSearch =
                !q ||
                b.bookingCode.toLowerCase().includes(q) ||
                b.customerName.toLowerCase().includes(q) ||
                b.productName.toLowerCase().includes(q) ||
                b.sku.toLowerCase().includes(q);

            const matchesFilter =
                (activeFilter === "active" && b.isActive) ||
                (activeFilter === "needs_check" &&
                    b.isActive &&
                    (b.status === "pending" || b.status === "shelf_check")) ||
                (activeFilter === "ready" &&
                    b.isActive &&
                    b.status === "ready_for_pickup") ||
                (activeFilter === "expiring" && b.isActive && b.expiringSoon) ||
                (activeFilter === "closed" &&
                    (b.isCompleted || b.isExpired || b.isCancelled));

            return matchesSearch && matchesFilter;
        });
    }, [bookings, searchQuery, activeFilter]);

    return (
        <div>
            <RetailerNavbar theme={theme} onToggleTheme={onToggleTheme} />
            <main className="partner-dashboard-container">
                <PickupStatsHeader
                    stats={stats}
                    loading={loadingStats}
                    onScanQr={() => setIsScannerOpen(true)}
                />

                <div className="pickups-main-grid">
                    <div>
                        <PickupSearchBar
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            activeFilter={activeFilter}
                            onFilterChange={setActiveFilter}
                            counts={counts}
                        />

                        <PickupBookingsList
                            bookings={filteredBookings}
                            loading={loadingBookings}
                            onAction={handleBookingAction}
                        />
                    </div>

                    <CounterBayStatus bookings={bookings} />
                </div>
            </main>

            <QrScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onCompleted={() => {
                    loadPickupStats();
                    loadBookings();
                }}
            />
        </div>
    );
}
