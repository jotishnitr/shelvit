import { useState } from "react";
import "./StoresSearchBar.css";
import RadiusSelector from "../Popups/RadiusSelector";
import {
    LuSearch,
    LuMapPin,
    LuSlidersHorizontal,
    LuX,
    LuShieldCheck,
    LuLocateFixed,
} from "react-icons/lu";

const CATEGORY_TABS = [
    { label: "All Stores", value: "all" },
    { label: "Electronics", value: "Electronics" },
    { label: "Cameras & Audio", value: "Camera" },
    { label: "Smartphones", value: "Smartphones" },
    { label: "Apple Authorised", value: "Apple" },
    { label: "Appliances", value: "Appliances" },
];

const RADIUS_OPTIONS = [
    { label: "Any", value: "" },
    { label: "2 km", value: "2" },
    { label: "5 km", value: "5" },
    { label: "10 km", value: "10" },
    { label: "25 km", value: "25" },
];

export default function StoresSearchBar({
    totalCount = 0,
    radius = "10",
    onRadiusChange,
    activeCategory = "all",
    onCategoryChange,
    sortBy = "nearest",
    onSortChange,
    filters,
    onToggleFilter,
    onSearch,
    onLocationDetected,
}) {
    const [query, setQuery] = useState("");
    const [showFiltersPanel, setShowFiltersPanel] = useState(false);
    const [isLocationPopupOpen, setIsLocationPopupOpen] = useState(false);
    const [selectedLocationLabel, setSelectedLocationLabel] = useState("");
    const [locationStatus, setLocationStatus] = useState("");

    function handleApplyPopupLocation(city, newRadius, details = {}) {
        setSelectedLocationLabel(city);
        if (onRadiusChange) {
            onRadiusChange(String(newRadius));
        }

        if (details.latitude != null && details.longitude != null) {
            setLocationStatus(
                `Searching near ${city} (${Number(details.latitude).toFixed(4)}, ${Number(
                    details.longitude
                ).toFixed(4)})`
            );
        } else {
            setLocationStatus(`Searching near ${city}`);
        }

        if (onLocationDetected) {
            onLocationDetected({
                lat: details.latitude ?? null,
                lng: details.longitude ?? null,
                city,
                address: details.address ?? null,
            });
        }
    }

    const activeFilterCount =
        (filters.verified ? 1 : 0) +
        (filters.hasPickup ? 1 : 0) +
        (filters.minRating ? 1 : 0);

    function handleSubmit(e) {
        e.preventDefault();
        if (onSearch) {
            onSearch(query.trim());
        }
    }

    function handleClearSearch() {
        setQuery("");
        if (onSearch) {
            onSearch("");
        }
    }

    return (
        <section className="ssb-wrapper" aria-label="Search Nearby Stores">
            {/* Top Status Chips */}
            <div className="ssb-status-row">
                <div className="ssb-status-left">
                    <span className="ssb-live-pill">
                        <span className="ssb-live-dot" />
                        Live Store Search Active
                    </span>
                    <span className="ssb-guarantee-pill">
                        <LuShieldCheck className="ssb-guarantee-icon" />
                        Zero-Walkaway Guarantee Active
                    </span>
                </div>
                <span className="ssb-sync-note">Verified local stores near you</span>
            </div>

            {/* Main Search Card */}
            <div className="ssb-card">
                <form className="ssb-form-row" onSubmit={handleSubmit} role="search">
                    <div className="ssb-input-box">
                        <LuSearch className="ssb-search-icon" />
                        <input
                            type="text"
                            className="ssb-input"
                            placeholder="Search local stores by name, area, or category..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            aria-label="Search nearby stores"
                        />
                        {query && (
                            <button
                                type="button"
                                className="ssb-clear-btn"
                                onClick={handleClearSearch}
                                aria-label="Clear search"
                            >
                                <LuX />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className={`ssb-locate-btn ${selectedLocationLabel ? "is-active" : ""}`}
                        onClick={() => setIsLocationPopupOpen(true)}
                        title="Use live location or enter a different address"
                    >
                        <LuLocateFixed className="ssb-locate-icon" />
                        <span>{selectedLocationLabel || "Set Location"}</span>
                    </button>

                    <div className="ssb-radius-select-box">
                        <LuMapPin className="ssb-radius-icon" />
                        <select
                            className="ssb-radius-select"
                            value={radius}
                            onChange={(e) => onRadiusChange && onRadiusChange(e.target.value)}
                            aria-label="Select search radius"
                        >
                            {RADIUS_OPTIONS.map((opt) => (
                                <option key={opt.label} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        className={`ssb-filter-btn ${showFiltersPanel ? "active" : ""}`}
                        onClick={() => setShowFiltersPanel((prev) => !prev)}
                    >
                        <LuSlidersHorizontal className="ssb-filter-icon" />
                        <span>Filters ({activeFilterCount})</span>
                    </button>

                    <button type="submit" className="ssb-search-btn">
                        Search
                    </button>
                </form>

                {/* Location Status Message */}
                {locationStatus && (
                    <p
                        className={`ssb-location-status ${
                            selectedLocationLabel ? "is-success" : ""
                        }`}
                    >
                        {locationStatus}
                    </p>
                )}

                {/* Quick Filter Pills */}
                <div className="ssb-quick-filters">
                    <span className="ssb-qf-label">Quick Filters:</span>
                    <button
                        type="button"
                        className={`ssb-qf-chip ${filters.verified ? "selected" : ""}`}
                        onClick={() => onToggleFilter && onToggleFilter("verified")}
                    >
                        Verified Store
                    </button>
                    <button
                        type="button"
                        className={`ssb-qf-chip ${filters.hasPickup ? "selected" : ""}`}
                        onClick={() => onToggleFilter && onToggleFilter("hasPickup")}
                    >
                        Pickup Counter Available
                    </button>
                    <button
                        type="button"
                        className={`ssb-qf-chip ${filters.minRating === 4.5 ? "selected" : ""}`}
                        onClick={() => onToggleFilter && onToggleFilter("topRated")}
                    >
                        Top Rated (4.5+)
                    </button>
                </div>

                {/* Expandable Extra Filters Panel */}
                {showFiltersPanel && (
                    <div className="ssb-extra-filters">
                        <label className="ssb-check-item">
                            <input
                                type="checkbox"
                                checked={filters.verified}
                                onChange={() => onToggleFilter && onToggleFilter("verified")}
                            />
                            <span>Verified Partner Stores Only</span>
                        </label>
                        <label className="ssb-check-item">
                            <input
                                type="checkbox"
                                checked={filters.hasPickup}
                                onChange={() => onToggleFilter && onToggleFilter("hasPickup")}
                            />
                            <span>Same-Day Pickup Counter</span>
                        </label>
                        <label className="ssb-check-item">
                            <input
                                type="checkbox"
                                checked={filters.minRating === 4.5}
                                onChange={() => onToggleFilter && onToggleFilter("topRated")}
                            />
                            <span>Rating 4.5 stars &amp; above</span>
                        </label>
                    </div>
                )}
            </div>

            {/* Category Tabs & Sort Dropdown Row */}
            <div className="ssb-tabs-row">
                <div className="ssb-tabs-list">
                    {CATEGORY_TABS.map((tab) => {
                        const isActive = activeCategory === tab.value;
                        return (
                            <button
                                key={tab.value}
                                type="button"
                                className={`ssb-tab-btn ${isActive ? "active" : ""}`}
                                onClick={() => onCategoryChange && onCategoryChange(tab.value)}
                            >
                                {tab.value === "all"
                                    ? `${tab.label} (${totalCount})`
                                    : tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="ssb-sort-box">
                    <label htmlFor="stores-sort-select" className="ssb-sort-label">
                        Sort by:
                    </label>
                    <select
                        id="stores-sort-select"
                        className="ssb-sort-select"
                        value={sortBy}
                        onChange={(e) => onSortChange && onSortChange(e.target.value)}
                    >
                        <option value="nearest">Nearest</option>
                        <option value="rating">Highest Rated</option>
                        <option value="name">Store Name (A–Z)</option>
                    </select>
                </div>
            </div>

            <RadiusSelector
                isOpen={isLocationPopupOpen}
                onClose={() => setIsLocationPopupOpen(false)}
                selectedCity={selectedLocationLabel || "Vijayawada"}
                selectedRadius={Number(radius) || 10}
                onApply={handleApplyPopupLocation}
            />
        </section>
    );
}
