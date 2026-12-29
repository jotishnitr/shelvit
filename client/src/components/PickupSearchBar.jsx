import { LuSearch, LuX } from "react-icons/lu";
import "./PickupSearchBar.css";

export default function PickupSearchBar({
    searchQuery,
    onSearchChange,
    activeFilter,
    onFilterChange,
    counts = {
        active: 0,
        needs_check: 0,
        ready: 0,
        expiring: 0,
        closed: 0,
    },
}) {
    const pills = [
        { id: "active", label: `All Active (${counts.active})` },
        { id: "needs_check", label: `Needs Check (${counts.needs_check})` },
        { id: "ready", label: `Ready at Counter (${counts.ready})` },
        { id: "expiring", label: `Expiring Soon (${counts.expiring})` },
        { id: "closed", label: `Completed / Expired (${counts.closed})` },
    ];

    return (
        <section className="psb-card" aria-label="Search and filter bookings">
            <div className="psb-search-wrap">
                <LuSearch className="psb-search-icon" aria-hidden="true" />
                <input
                    type="text"
                    className="psb-search-input"
                    placeholder="Search by booking ID, customer name, product, or model..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
                {searchQuery && (
                    <button
                        type="button"
                        className="psb-clear-btn"
                        aria-label="Clear search"
                        onClick={() => onSearchChange("")}
                    >
                        <LuX />
                    </button>
                )}
            </div>

            <div className="psb-pills" role="tablist" aria-label="Booking filters">
                {pills.map((pill) => (
                    <button
                        key={pill.id}
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === pill.id}
                        className={`psb-pill ${
                            activeFilter === pill.id ? "active" : ""
                        }`}
                        onClick={() => onFilterChange(pill.id)}
                    >
                        {pill.label}
                    </button>
                ))}
            </div>
        </section>
    );
}
