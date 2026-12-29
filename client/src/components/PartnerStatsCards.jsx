import {
    LuBanknote,
    LuClipboardList,
    LuBadgeCheck,
    LuRadio,
} from "react-icons/lu";
import "./PartnerStatsCards.css";

const DEFAULT_STATS = {
    todayRevenue: "₹0.00",
    revenueTrend: "0% vs yesterday",
    activePickups: 0,
    activePickupsNote: "0 ready at counter · 0 booked today",
    conversionRate: "0%",
    conversionNote: "0 of 0 completed",
    posHealth: "99.98%",
    posHealthNote: "Synced just now · Store POS",
};

export default function PartnerStatsCards({
    stats = DEFAULT_STATS,
    loading = false,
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

            {/* Card 4: POS Sync Health */}
            <article className="pstats-card">
                <div className="pstats-top">
                    <span className="pstats-label">POS Sync Health</span>
                    <span
                        className="pstats-icon pstats-icon-teal"
                        aria-hidden="true"
                    >
                        <LuRadio />
                    </span>
                </div>
                <div className="pstats-value-row">
                    <span className="pstats-value">{stats.posHealth}</span>
                    <span className="pstats-live-dot" aria-hidden="true" />
                </div>
                <p className="pstats-note">{stats.posHealthNote}</p>
            </article>
        </section>
    );
}
