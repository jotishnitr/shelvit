import { useEffect, useState } from "react";
import "./RadiusSelector.css";
import {
    LuMapPin,
    LuLocateFixed,
    LuSearch,
    LuX,
    LuCheck,
} from "react-icons/lu";

const POPULAR_CITIES = [
    "Bengaluru",
    "Hyderabad",
    "Mumbai",
    "Delhi",
    "Chennai",
    "Pune",
];

const RADIUS_OPTIONS = [2, 5, 10, 25];

export default function RadiusSelector({
    isOpen,
    onClose,
    selectedCity = "Bengaluru",
    selectedRadius = 10,
    onApply,
}) {
    const [cityInput, setCityInput] = useState(selectedCity);
    const [radius, setRadius] = useState(selectedRadius);
    const [coords, setCoords] = useState({ latitude: null, longitude: null });
    const [detectedAddress, setDetectedAddress] = useState(null);
    const [isDetecting, setIsDetecting] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [statusType, setStatusType] = useState("neutral");

    // Sync local state whenever the popup opens
    useEffect(() => {
        if (isOpen) {
            setCityInput(selectedCity);
            setRadius(selectedRadius);
            setCoords({ latitude: null, longitude: null });
            setDetectedAddress(null);
            setStatusMessage("");
            setStatusType("neutral");
        }
    }, [isOpen, selectedCity, selectedRadius]);

    // Close popup on Escape key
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

    // Detect user's current city using browser Geolocation API
    function handleDetectLocation() {
        if (!navigator.geolocation) {
            setStatusMessage("Location detection is not supported by your browser.");
            setStatusType("error");
            return;
        }

        setIsDetecting(true);
        setStatusMessage("Detecting your current location...");
        setStatusType("neutral");

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setCoords({ latitude, longitude });

                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                    );
                    const data = await response.json();
                    const address = data.address || {};
                    const detectedCity =
                        address.city ||
                        address.town ||
                        address.village ||
                        address.state_district ||
                        address.suburb ||
                        "Detected Area";

                    setCityInput(detectedCity);
                    setDetectedAddress(data.display_name || detectedCity);
                    setStatusMessage(`Location detected: ${detectedCity}`);
                    setStatusType("success");
                } catch (error) {
                    console.error("Reverse geocoding error:", error);
                    setStatusMessage(
                        `GPS found (${latitude.toFixed(2)}, ${longitude.toFixed(2)}). Please confirm your city below.`
                    );
                    setStatusType("neutral");
                } finally {
                    setIsDetecting(false);
                }
            },
            () => {
                setIsDetecting(false);
                setStatusMessage(
                    "Location permission denied. Please search or pick a city below."
                );
                setStatusType("error");
            }
        );
    }

    async function handleApply(e) {
        e.preventDefault();
        const finalCity = cityInput.trim() || selectedCity;
        let finalLat = coords.latitude;
        let finalLng = coords.longitude;
        let finalAddress = detectedAddress;

        // If user typed a city/address manually (no GPS coords yet), geocode it
        if (finalLat == null || finalLng == null) {
            setIsDetecting(true);
            setStatusMessage(`Finding coordinates for ${finalCity}...`);
            setStatusType("neutral");
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
                        finalCity
                    )}`
                );
                const results = await res.json();
                if (results && results.length > 0) {
                    finalLat = Number(results[0].lat);
                    finalLng = Number(results[0].lon);
                    finalAddress = results[0].display_name || finalCity;
                }
            } catch (error) {
                console.error("Geocoding error:", error);
            } finally {
                setIsDetecting(false);
            }
        }

        if (onApply) {
            onApply(finalCity, radius, {
                latitude: finalLat,
                longitude: finalLng,
                address: finalAddress,
            });
        }
        if (onClose) {
            onClose();
        }
    }

    return (
        <div
            className="radius-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Choose Location and Search Radius"
        >
            <div
                className="radius-modal"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="radius-header">
                    <div className="radius-header-left">
                        <div className="radius-header-icon">
                            <LuMapPin />
                        </div>
                        <div>
                            <h2 className="radius-title">Choose Your Location</h2>
                            <p className="radius-subtitle">
                                Find nearby stores &amp; real-time stock around you
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="radius-close-btn"
                        onClick={onClose}
                        aria-label="Close popup"
                    >
                        <LuX />
                    </button>
                </div>

                <form className="radius-body" onSubmit={handleApply}>
                    {/* Detect My Location */}
                    <button
                        type="button"
                        className="detect-location-btn"
                        onClick={handleDetectLocation}
                        disabled={isDetecting}
                    >
                        <LuLocateFixed className="detect-icon" />
                        <span>
                            {isDetecting ? "Detecting location..." : "Detect My Location"}
                        </span>
                    </button>

                    {statusMessage && (
                        <p className={`radius-status-msg status-${statusType}`}>
                            {statusMessage}
                        </p>
                    )}

                    {/* Search City / Pincode */}
                    <div className="radius-field-group">
                        <label htmlFor="city-search-input" className="radius-label">
                            Search City or Pincode
                        </label>
                        <div className="radius-input-box">
                            <LuSearch className="radius-input-icon" />
                            <input
                                id="city-search-input"
                                type="text"
                                className="radius-input"
                                placeholder="Enter pincode or area (e.g., Indiranagar)"
                                value={cityInput}
                                onChange={(e) => {
                                    setCityInput(e.target.value);
                                    setCoords({ latitude: null, longitude: null });
                                    setDetectedAddress(null);
                                }}
                            />
                        </div>
                    </div>

                    {/* Popular Cities */}
                    <div className="radius-field-group">
                        <span className="radius-label">Popular Cities</span>
                        <div className="popular-cities-grid">
                            {POPULAR_CITIES.map((city) => {
                                const isSelected =
                                    cityInput.trim().toLowerCase() === city.toLowerCase();
                                return (
                                    <button
                                        key={city}
                                        type="button"
                                        className={`city-chip ${isSelected ? "selected" : ""}`}
                                        onClick={() => {
                                            setCityInput(city);
                                            setCoords({ latitude: null, longitude: null });
                                            setDetectedAddress(null);
                                            setStatusMessage("");
                                        }}
                                    >
                                        <span>{city}</span>
                                        {isSelected && <LuCheck className="chip-check" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Search Distance */}
                    <div className="radius-field-group">
                        <span className="radius-label">Search Distance</span>
                        <div className="distance-options-row">
                            {RADIUS_OPTIONS.map((km) => (
                                <button
                                    key={km}
                                    type="button"
                                    className={`distance-chip ${radius === km ? "selected" : ""}`}
                                    onClick={() => setRadius(km)}
                                >
                                    {km} km
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="radius-footer">
                        <button
                            type="button"
                            className="radius-cancel-btn"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="radius-apply-btn">
                            Apply Location
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
