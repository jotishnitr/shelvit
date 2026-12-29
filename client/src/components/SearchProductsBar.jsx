import { useEffect, useRef, useState } from "react";
import "./SearchProductsBar.css";
import { FiSearch } from "react-icons/fi";
import {
    LuX,
    LuSlidersHorizontal,
    LuTag,
    LuCircleCheck,
    LuClock,
    LuArrowUpRight,
} from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";

const RECENT_KEY = "zelmora-recent-searches";

export default function SearchProductsBar({
    initialQuery = "Sony WH-1000XM5 Wireless Headphones",
    minPrice = 0,
    maxPrice = 500000,
    initialTargetPrice = 500000,
    activeFilterCount = 3,
    matchingStores = 3,
    totalStores = 4,
    onSearch,
    onFilterClick,
    onTargetPriceChange,
}) {
    const [query, setQuery] = useState(initialQuery);
    const [targetPrice, setTargetPrice] = useState(initialTargetPrice);
    const [suggestions, setSuggestions] = useState([]);
    const [recentSearches, setRecentSearches] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        } catch {
            return [];
        }
    });
    const [showDropdown, setShowDropdown] = useState(false);
    const searchBoxRef = useRef(null);

    const sliderPercent = ((targetPrice - minPrice) / (maxPrice - minPrice)) * 100;

    // Keep input synced when initialQuery changes (e.g. from Dashboard QuickSearch)
    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    // Close suggestions dropdown on outside click
    useEffect(() => {
        function handleClickOutside(e) {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
                setShowDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Debounced live autocomplete suggestions from backend (pg_trgm typo-tolerant)
    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setSuggestions([]);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                const res = await apiFetch(
                    `/api/SearchProducts/suggestions?q=${encodeURIComponent(
                        trimmed
                    )}`
                );
                if (res.ok) {
                    const data = await res.json();
                    setSuggestions(data);
                }
            } catch (err) {
                console.error("Error loading suggestions:", err);
            }
        }, 250);

        return () => clearTimeout(timer);
    }, [query]);

    function saveRecentSearch(term) {
        const clean = term.trim();
        if (!clean) return;
        const updated = [
            clean,
            ...recentSearches.filter((r) => r.toLowerCase() !== clean.toLowerCase()),
        ].slice(0, 5);
        setRecentSearches(updated);
        localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    }

    function handlePriceChange(value) {
        const numericValue = Number(value);
        if (Number.isNaN(numericValue)) return;
        const clamped = Math.min(maxPrice, Math.max(minPrice, numericValue));
        setTargetPrice(clamped);
        if (onTargetPriceChange) {
            onTargetPriceChange(clamped);
        }
    }

    function runSearch(searchTerm) {
        const clean = searchTerm.trim();
        setQuery(clean);
        setShowDropdown(false);
        if (clean) saveRecentSearch(clean);
        if (onSearch) {
            onSearch(clean, targetPrice);
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        runSearch(query);
    }

    function formatINR(amount) {
        return "₹" + Number(amount).toLocaleString("en-IN");
    }

    const hasSuggestions = suggestions.length > 0;
    const hasRecent = recentSearches.length > 0;

    return (
        <section className="sp-search-wrapper" aria-label="Search Products">
            <form className="sp-search-card" onSubmit={handleSubmit} role="search">
                {/* Top Row: Search Input + Autocomplete + Filters + Search Button */}
                <div className="sp-search-top-row">
                    <div className="sp-search-autocomplete" ref={searchBoxRef}>
                        <div className="sp-search-input-box">
                            <FiSearch className="sp-search-icon" aria-hidden="true" />
                            <input
                                type="text"
                                className="sp-search-input"
                                value={query}
                                onFocus={() => setShowDropdown(true)}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setShowDropdown(true);
                                }}
                                placeholder="Search products, brands, or model #..."
                                aria-label="Search products"
                                autoComplete="off"
                            />
                            {query && (
                                <button
                                    type="button"
                                    className="sp-clear-btn"
                                    onClick={() => {
                                        setQuery("");
                                        setSuggestions([]);
                                        setShowDropdown(true);
                                    }}
                                    aria-label="Clear search"
                                >
                                    <LuX />
                                </button>
                            )}
                        </div>

                        {/* Live Suggestions / Recent Searches Dropdown */}
                        {showDropdown && (hasSuggestions || hasRecent) && (
                            <div className="sp-dropdown" role="listbox">
                                {hasSuggestions && (
                                    <div className="sp-dropdown-group">
                                        <span className="sp-dropdown-label">
                                            Suggestions
                                        </span>
                                        {suggestions.map((item) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className="sp-dropdown-item"
                                                onClick={() => runSearch(item.name)}
                                            >
                                                <FiSearch className="sp-dd-icon" />
                                                <span className="sp-dd-text">
                                                    {item.name}
                                                </span>
                                                <span className="sp-dd-meta">
                                                    {item.brand}
                                                </span>
                                                <LuArrowUpRight className="sp-dd-arrow" />
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {hasRecent && (
                                    <div className="sp-dropdown-group">
                                        <span className="sp-dropdown-label">
                                            Recent Searches
                                        </span>
                                        {recentSearches.map((term) => (
                                            <button
                                                key={term}
                                                type="button"
                                                className="sp-dropdown-item"
                                                onClick={() => runSearch(term)}
                                            >
                                                <LuClock className="sp-dd-icon" />
                                                <span className="sp-dd-text">{term}</span>
                                                <LuArrowUpRight className="sp-dd-arrow" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="sp-filter-btn"
                        onClick={onFilterClick}
                    >
                        <LuSlidersHorizontal className="sp-filter-icon" />
                        <span>Filters ({activeFilterCount})</span>
                    </button>

                    <button type="submit" className="sp-submit-btn">
                        Search
                    </button>
                </div>

                {/* Bottom Row: Target Price Slider + Manual Input + Match Pill */}
                <div className="sp-target-price-row">
                    <div className="sp-target-label">
                        <LuTag className="sp-tag-icon" />
                        <span>Set Target Price</span>
                    </div>

                    <div className="sp-slider-section">
                        <div className="sp-slider-track-wrapper">
                            <input
                                type="range"
                                className="sp-price-slider"
                                min={minPrice}
                                max={maxPrice}
                                step={1000}
                                value={targetPrice}
                                onChange={(e) => handlePriceChange(e.target.value)}
                                aria-label="Set target price"
                                style={{
                                    background: `linear-gradient(to right, #0d766e 0%, #0d766e ${sliderPercent}%, #e2e8f0 ${sliderPercent}%, #e2e8f0 100%)`,
                                }}
                            />
                        </div>
                        <div className="sp-slider-labels">
                            <span>{formatINR(minPrice)}</span>
                            <span className="sp-slider-current">
                                {formatINR(targetPrice)}
                            </span>
                            <span>{formatINR(maxPrice)}</span>
                        </div>
                    </div>

                    <div className="sp-price-input-group">
                        <span className="sp-currency-symbol">₹</span>
                        <input
                            type="number"
                            className="sp-price-number-input"
                            min={minPrice}
                            max={maxPrice}
                            step={1000}
                            value={targetPrice}
                            onChange={(e) => {
                                const val = e.target.value;
                                setTargetPrice(val === "" ? "" : Number(val));
                            }}
                            onBlur={(e) => handlePriceChange(e.target.value || minPrice)}
                            aria-label="Target price amount"
                        />
                    </div>

                    <div className="sp-match-pill">
                        <LuCircleCheck className="sp-match-icon" />
                        <span>
                            {matchingStores} of {totalStores} local stores match your target
                        </span>
                    </div>
                </div>
            </form>
        </section>
    );
}
