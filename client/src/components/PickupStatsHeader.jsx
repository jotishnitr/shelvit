import {
    LuDownload,
    LuQrCode,
    LuClipboardList,
    LuClock,
    LuCircleCheck,
    LuShieldCheck,
} from "react-icons/lu";
import "./PickupStatsHeader.css";

const DEFAULT_STATS = {
    activeBookings: 12,
    activeNote: "4 ready at counter · 3 awaiting check",
    expiringSoon: 2,
    expiringNote: "Auto-released if customer doesn't arrive",
    completedToday: 18,
    completedNote: "₹48,200 settled",
    advanceProtected: "₹12,400.00",
    advanceNote: "Zero-Walkaway™ refundable deposits",
};

export default function PickupStatsHeader({
    stats = DEFAULT_STATS,
    loading = false,
    onExportLog,
    onScanQr,
}) {
    return (
        <section
            className="pkh-top-section"
            aria-label="Pickup Bookings Summary"
        >
            {/* Header Row with Title & Action Buttons */}
            <header className="pkh-header-row">
                <div className="pkh-header-text">
                    <h1 className="pkh-page-title">
                        Pickup Bookings &amp; Handover
                    </h1>
                    <p className="pkh-page-subtitle">
                        Manage active customer bookings, check expiring pickups,
                        and verify customer QR passes at the counter.
                    </p>
                </div>

                <div className="pkh-header-actions">
                    <button
                        type="button"
                        className="pkh-btn pkh-btn-secondary"
                        onClick={onExportLog}
                    >
                        <LuDownload aria-hidden="true" />
                        <span>Download Report</span>
                    </button>
                    <button
                        type="button"
                        className="pkh-btn pkh-btn-primary"
                        onClick={onScanQr}
                    >
                        <LuQrCode aria-hidden="true" />
                        <span>Scan Pickup QR</span>
                    </button>
                </div>
            </header>

            {/* 4 Pickup KPI Stats Cards */}
            <div className="pkh-stats-grid">
                {/* Card 1: Active Bookings */}
                <article className="pkh-stat-card">
                    <div className="pkh-stat-top">
                        <span className="pkh-stat-label">Active Bookings</span>
                        <span
                            className="pkh-stat-icon pkh-icon-teal"
                            aria-hidden="true"
                        >
                            <LuClipboardList />
                        </span>
                    </div>
                    <div className="pkh-stat-value">
                        {loading ? "—" : stats.activeBookings}
                    </div>
                    <p className="pkh-stat-note">
                        {loading ? "Loading..." : stats.activeNote}
                    </p>
                </article>

                {/* Card 2: Expiring Soon (<1h) */}
                <article className="pkh-stat-card">
                    <div className="pkh-stat-top">
                        <span className="pkh-stat-label">
                            Expiring Soon (&lt;1h)
                        </span>
                        <span
                            className="pkh-stat-icon pkh-icon-amber"
                            aria-hidden="true"
                        >
                            <LuClock />
                        </span>
                    </div>
                    <div className="pkh-stat-value pkh-val-amber">
                        {loading ? "—" : stats.expiringSoon}
                    </div>
                    <p className="pkh-stat-note">{stats.expiringNote}</p>
                </article>

                {/* Card 3: Picked Up Today */}
                <article className="pkh-stat-card">
                    <div className="pkh-stat-top">
                        <span className="pkh-stat-label">Picked Up Today</span>
                        <span
                            className="pkh-stat-icon pkh-icon-teal"
                            aria-hidden="true"
                        >
                            <LuCircleCheck />
                        </span>
                    </div>
                    <div className="pkh-stat-value">
                        {loading ? "—" : stats.completedToday}
                    </div>
                    <p className="pkh-stat-note pkh-note-teal">
                        {loading ? "Calculating..." : stats.completedNote}
                    </p>
                </article>

                {/* Card 4: Advance Money Held */}
                <article className="pkh-stat-card">
                    <div className="pkh-stat-top">
                        <span className="pkh-stat-label">
                            Advance Money Held
                        </span>
                        <span
                            className="pkh-stat-icon pkh-icon-slate"
                            aria-hidden="true"
                        >
                            <LuShieldCheck />
                        </span>
                    </div>
                    <div className="pkh-stat-value">
                        {loading ? "—" : stats.advanceProtected}
                    </div>
                    <p className="pkh-stat-note">{stats.advanceNote}</p>
                </article>
            </div>
        </section>
    );
}
