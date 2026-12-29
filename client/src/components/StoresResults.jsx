import "./StoresResults.css";
import {
    LuCircleCheck,
    LuStar,
    LuMapPin,
    LuClock,
    LuStore,
    LuShieldCheck,
    LuNavigation,
    LuPackage,
    LuHeart,
} from "react-icons/lu";

export default function StoresResults({
    stores = [],
    loading = false,
    savedStoreIds = [],
    onToggleSave,
    onBrowseStore,
}) {
    function handleDirectionsClick(store) {
        const destination = [store.name, store.address, store.city]
            .filter(Boolean)
            .join(", ");
        if (!destination) return;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            destination
        )}`;
        window.open(mapsUrl, "_blank", "noopener,noreferrer");
    }

    if (loading) {
        return (
            <section className="sr-wrapper" aria-live="polite">
                <div className="sr-state-card">Loading nearby stores...</div>
            </section>
        );
    }

    if (!stores || stores.length === 0) {
        return (
            <section className="sr-wrapper" aria-live="polite">
                <div className="sr-state-card">
                    <h3 className="sr-empty-title">No stores found</h3>
                    <p className="sr-empty-text">
                        Try increasing your search distance, choosing another category, or
                        clearing filters.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="sr-wrapper" aria-label="Nearby Stores List">
            <div className="sr-list">
                {stores.map((store) => (
                    <article key={store.id} className="sr-store-card">
                        {/* Store Name & Verified Badge */}
                        <div className="sr-name-row">
                            <div className="sr-name-left">
                                <h3 className="sr-store-name">{store.name}</h3>
                                {store.is_verified && (
                                    <span className="sr-verified-badge">
                                        <LuCircleCheck className="sr-badge-icon" />
                                        <span>Verified Store</span>
                                    </span>
                                )}
                            </div>

                            <button
                                type="button"
                                className={`sr-save-btn ${
                                    savedStoreIds.includes(Number(store.id)) ? "is-saved" : ""
                                }`}
                                onClick={() => onToggleSave && onToggleSave(store.id)}
                                title={
                                    savedStoreIds.includes(Number(store.id))
                                        ? "Remove from saved stores"
                                        : "Save store"
                                }
                            >
                                <LuHeart className="sr-heart-icon" />
                                <span>
                                    {savedStoreIds.includes(Number(store.id))
                                        ? "Saved"
                                        : "Save"}
                                </span>
                            </button>
                        </div>

                        {/* Rating, Distance, Address & Opening Hours */}
                        <div className="sr-meta-row">
                            <span className="sr-rating">
                                <LuStar className="sr-star-icon" />
                                <strong>{store.rating || "4.5"}</strong>
                            </span>

                            <span className="sr-meta-item">
                                ·{" "}
                                {store.distance_km != null &&
                                    !Number.isNaN(Number(store.distance_km))
                                    ? `${Number(store.distance_km).toFixed(2)} km away`
                                    : "Set location for distance"}
                            </span>

                            {store.address && (
                                <span className="sr-meta-item sr-address">
                                    · <LuMapPin className="sr-inline-icon" />
                                    {store.address}
                                </span>
                            )}

                            {store.opening_hours && (
                                <span className="sr-meta-item sr-hours">
                                    · <LuClock className="sr-inline-icon" />
                                    {store.opening_hours}
                                </span>
                            )}
                        </div>

                        {/* Category Strip */}
                        <div className="sr-inventory-strip">
                            <span className="sr-inventory-left">
                                <span className="sr-green-dot" />
                                <LuStore className="sr-store-icon" />
                                <span>
                                    Category: <strong>{store.category || "Electronics"}</strong>
                                    {store.area ? ` · ${store.area}` : ""}
                                </span>
                            </span>

                            {store.phone && (
                                <span className="sr-phone-text">Call: {store.phone}</span>
                            )}
                        </div>

                        {/* Footer Badges & Actions */}
                        <div className="sr-footer-row">
                            <div className="sr-perks-group">
                                {store.has_pickup_counter && (
                                    <span className="sr-perk-badge">
                                        <LuPackage className="sr-perk-icon" />
                                        <span>Express Pickup</span>
                                    </span>
                                )}
                                <span className="sr-perk-badge">
                                    <LuShieldCheck className="sr-perk-icon" />
                                    <span>100% Refundable</span>
                                </span>
                            </div>

                            <div className="sr-actions-group">
                                <button
                                    type="button"
                                    className="sr-btn-directions"
                                    onClick={() => handleDirectionsClick(store)}
                                >
                                    <LuNavigation className="sr-btn-icon" />
                                    <span>Directions</span>
                                </button>

                                <button
                                    type="button"
                                    className="sr-btn-browse"
                                    onClick={() => onBrowseStore && onBrowseStore(store)}
                                >
                                    Browse Inventory
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
