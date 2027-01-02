import {
    LuBanknote,
    LuClipboardList,
    LuBadgeCheck,
    LuInbox,
} from "react-icons/lu";
import "./PartnerStatsCards.css";

const DEFAULT_STATS = {
    todayRevenue: "₹0.00",
    revenueTrend: "0% vs yesterday",
    activePickups: 0,
    activePickupsNote: "0 ready at counter · 0 booked today",
    conversionRate: "0%",
    conversionNote: "0 of 0 completed",
    pendingRequests: 0,
    pendingRequestsNote: "Waiting for shelf check",
};

export default function PartnerStatsCards({
    stats = DEFAULT_STATS,
    loading = false,
    onRequestsClick,
}) {
    return (
        <section className="pstats-grid" aria-label="Retailer Key Metrics">
            {/* Card 1: Today's Booking Revenue */}
            <article className="pstats-card">
                <div className="pstats-top">
                    <span className="pstats-label">
                        Today&apos;s Booking Revenue
                    </span>
                    <span
                        className="pstats-icon pstats-icon-teal"
                        aria-hidden="true"
                    >
                        <LuBanknote />
                    </span>
                </div>
                <div className="pstats-value-row">
                    <span className="pstats-value">
                        {loading ? "—" : stats.todayRevenue}
                    </span>
                    <span className="pstats-trend-pill">
                        {loading ? "Loading..." : stats.revenueTrend}
                    </span>
                </div>
            </article>

            {/* Card 2: Active Pickup Bookings */}
            <article className="pstats-card">
                <div className="pstats-top">
                    <span className="pstats-label">
                        Active Pickup Bookings
                    </span>
                    <span
                        className="pstats-icon pstats-icon-slate"
                        aria-hidden="true"
                    >
                        <LuClipboardList />
                    </span>
                </div>
                <div className="pstats-value">
                    {loading ? "—" : stats.activePickups}
                </div>
                <p className="pstats-note">
                    {loading ? "Loading bookings..." : stats.activePickupsNote}
                </p>
            </article>

            {/* Card 3: Booking-to-Sale Rate */}
            <article className="pstats-card">
                <div className="pstats-top">
                    <span className="pstats-label">Booking-to-Sale Rate</span>
                    <span
                        className="pstats-icon pstats-icon-teal"
                        aria-hidden="true"
                    >
                        <LuBadgeCheck />
                    </span>
                </div>
                <div className="pstats-value">
                    {loading ? "—" : stats.conversionRate}
                </div>
                <p className="pstats-note pstats-note-accent">
                    {loading ? "Calculating..." : stats.conversionNote}
                </p>
            </article>

            {/* Card 4: Pending Booking Requests */}
            <article
                className="pstats-card"
                onClick={onRequestsClick}
                style={onRequestsClick ? { cursor: "pointer" } : undefined}
                role={onRequestsClick ? "button" : undefined}
                tabIndex={onRequestsClick ? 0 : undefined}
                onKeyDown={
                    onRequestsClick
                        ? (e) => {
                              if (e.key === "Enter" || e.key === " ") onRequestsClick();
                          }
                        : undefined
                }
            >
                <div className="pstats-top">
                    <span className="pstats-label">Pending Requests</span>
                    <span
                        className="pstats-icon pstats-icon-teal"
                        aria-hidden="true"
                    >
                        <LuInbox />
                    </span>
                </div>
                <div className="pstats-value-row">
                    <span className="pstats-value">
                        {loading ? "—" : (stats.pendingRequests ?? 0)}
                    </span>
                    {!loading && Number(stats.pendingRequests || 0) > 0 && (
                        <span className="pstats-live-dot" aria-hidden="true" />
                    )}
                </div>
                <p className="pstats-note">
                    {loading
                        ? "Checking requests..."
                        : stats.pendingRequestsNote || "Click to review requests"}
                </p>
            </article>
        </section>
    );
}
