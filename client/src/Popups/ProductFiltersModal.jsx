import { useEffect, useState } from "react";
import "./ProductFiltersModal.css";
import { LuSlidersHorizontal, LuX } from "react-icons/lu";

const DISTANCE_OPTIONS = [
    { label: "Any", value: "" },
    { label: "2 km", value: 2 },
    { label: "5 km", value: 5 },
    { label: "10 km", value: 10 },
    { label: "25 km", value: 25 },
];

const CITY_OPTIONS = ["", "Vijayawada", "Bengaluru", "Hyderabad", "Mumbai"];

export default function ProductFiltersModal({
    isOpen,
    onClose,
    filters,
    onApply,
    onClear,
}) {
    const [city, setCity] = useState(filters.city || "");
    const [maxDistance, setMaxDistance] = useState(filters.maxDistance || "");
    const [inStockOnly, setInStockOnly] = useState(Boolean(filters.inStockOnly));

    useEffect(() => {
        if (isOpen) {
            setCity(filters.city || "");
            setMaxDistance(filters.maxDistance || "");
            setInStockOnly(Boolean(filters.inStockOnly));
        }
    }, [isOpen, filters]);

    useEffect(() => {
        if (!isOpen) return;

        function handleKeyDown(e) {
            if (e.key === "Escape" && onClose) {
                onClose();
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    function handleApply(e) {
        e.preventDefault();
        if (onApply) {
            onApply({
                city,
                maxDistance: maxDistance === "" ? "" : Number(maxDistance),
                inStockOnly,
            });
        }
        if (onClose) {
            onClose();
        }
    }

    function handleReset() {
        setCity("");
        setMaxDistance("");
        setInStockOnly(false);
        if (onClear) {
            onClear();
        }
        if (onClose) {
            onClose();
        }
    }

    return (
        <div
            className="pf-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Product Search Filters"
        >
            <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="pf-header">
                    <div className="pf-header-left">
                        <div className="pf-header-icon">
                            <LuSlidersHorizontal />
                        </div>
                        <div>
                            <h2 className="pf-title">Filter Results</h2>
                            <p className="pf-subtitle">
                                Narrow down products by city, distance &amp; stock
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="pf-close-btn"
                        onClick={onClose}
                        aria-label="Close filters"
                    >
                        <LuX />
                    </button>
                </div>

                {/* Body */}
                <form className="pf-body" onSubmit={handleApply}>
                    {/* City Filter */}
                    <div className="pf-field-group">
                        <label htmlFor="pf-city-select" className="pf-label">
                            City
                        </label>
                        <select
                            id="pf-city-select"
                            className="pf-select"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                        >
                            {CITY_OPTIONS.map((option) => (
                                <option key={option || "all"} value={option}>
                                    {option || "All Cities"}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Max Distance Filter */}
                    <div className="pf-field-group">
                        <span className="pf-label">Maximum Distance</span>
                        <div className="pf-distance-row">
                            {DISTANCE_OPTIONS.map((opt) => (
                                <button
                                    key={opt.label}
                                    type="button"
                                    className={`pf-distance-chip ${
                                        String(maxDistance) === String(opt.value)
                                            ? "selected"
                                            : ""
                                    }`}
                                    onClick={() => setMaxDistance(opt.value)}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Availability Toggle */}
                    <label className="pf-checkbox-row">
                        <input
                            type="checkbox"
                            checked={inStockOnly}
                            onChange={(e) => setInStockOnly(e.target.checked)}
                        />
                        <span>In Stock Only (Ready for Pickup Today)</span>
                    </label>

                    {/* Footer Buttons */}
                    <div className="pf-footer">
                        <button
                            type="button"
                            className="pf-clear-btn"
                            onClick={handleReset}
                        >
                            Clear All
                        </button>
                        <button type="submit" className="pf-apply-btn">
                            Apply Filters
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
