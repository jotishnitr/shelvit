import { useEffect, useState } from "react";
import "./SavedBagModal.css";
import {
    LuShoppingBag,
    LuHeart,
    LuX,
    LuTrash2,
    LuNavigation,
    LuStar,
    LuPackage,
} from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh } from "../utils/refreshBus";

function formatINR(amount) {
    if (amount == null || Number.isNaN(Number(amount))) return "₹0";
    return "₹" + Number(amount).toLocaleString("en-IN");
}

export default function SavedBagModal({
    isOpen,
    onClose,
    userId,
    initialTab = "bag",
}) {
    const [activeTab, setActiveTab] = useState(initialTab);
    const [bagItems, setBagItems] = useState([]);
    const [savedStores, setSavedStores] = useState([]);
    const [loadingStores, setLoadingStores] = useState(false);

    function loadBag() {
        try {
            setBagItems(JSON.parse(localStorage.getItem("shelvit-bag") || "[]"));
        } catch {
            setBagItems([]);
        }
    }

    async function loadSavedStores() {
        if (!userId) {
            setSavedStores([]);
            return;
        }
        setLoadingStores(true);
        try {
            const res = await apiFetch(
                `/api/saved-stores/${userId}`
            );
            if (res.ok) {
                setSavedStores(await res.json());
            }
        } catch (err) {
            console.error("Error loading saved stores:", err);
        } finally {
            setLoadingStores(false);
        }
    }

    useEffect(() => {
        if (!isOpen) return;
        setActiveTab(initialTab);
        loadBag();
        loadSavedStores();

        function handleKeyDown(e) {
            if (e.key === "Escape" && onClose) onClose();
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, userId, initialTab]);

    if (!isOpen) return null;

    function handleRemoveBagItem(key) {
        const updated = bagItems.filter(
            (item) => (item.inventory_id ?? item.id) !== key
        );
        setBagItems(updated);
        localStorage.setItem("shelvit-bag", JSON.stringify(updated));
        window.dispatchEvent(new Event("shelvit-bag-updated"));
    }

    async function handleUnsaveStore(storeId) {
        try {
            const res = await apiFetch(
                "/api/saved-stores/toggle",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ store_id: storeId }),
                }
            );
            if (res.ok) {
                setSavedStores((prev) =>
                    prev.filter((s) => Number(s.store_id) !== Number(storeId))
                );
                window.dispatchEvent(new Event("shelvit-stores-updated"));
                emitDataRefresh();
            }
        } catch (err) {
            console.error("Error removing saved store:", err);
        }
    }

    function handleDirections(store) {
        const dest = [store.name, store.address, store.city]
            .filter(Boolean)
            .join(", ");
        window.open(
            `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`,
            "_blank",
            "noopener,noreferrer"
        );
    }

    const totalPrice = bagItems.reduce(
        (sum, item) => sum + Number(item.price || 0),
        0
    );

    return (
        <div
            className="bag-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag and Saved Stores"
        >
            <div className="bag-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bag-header">
                    <div className="bag-header-left">
                        <div className="bag-header-icon">
                            <LuShoppingBag />
                        </div>
                        <div>
                            <h2 className="bag-title">My Bag &amp; Favourites</h2>
                            <p className="bag-subtitle">
                                Quick access to your shortlisted products &amp; stores
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="bag-close-btn"
                        onClick={onClose}
                        aria-label="Close bag"
                    >
                        <LuX />
                    </button>
                </div>

                {/* Tabs */}
                <div className="bag-tabs">
                    <button
                        type="button"
                        className={`bag-tab ${activeTab === "bag" ? "active" : ""}`}
                        onClick={() => setActiveTab("bag")}
                    >
                        <LuShoppingBag />
                        <span>My Bag ({bagItems.length})</span>
                    </button>
                    <button
                        type="button"
                        className={`bag-tab ${activeTab === "stores" ? "active" : ""}`}
                        onClick={() => setActiveTab("stores")}
                    >
                        <LuHeart />
                        <span>Saved Stores ({savedStores.length})</span>
                    </button>
                </div>

                {/* Content */}
                <div className="bag-body">
                    {activeTab === "bag" && (
                        <>
                            {bagItems.length === 0 ? (
                                <div className="bag-empty">
                                    <LuShoppingBag className="bag-empty-icon" />
                                    <p className="bag-empty-title">Your bag is empty</p>
                                    <p className="bag-empty-text">
                                        Tap &ldquo;Add to Bag&rdquo; on any product to shortlist it
                                        here.
                                    </p>
                                </div>
                            ) : (
                                <div className="bag-list">
                                    {bagItems.map((item) => {
                                        const key = item.inventory_id ?? item.id;
                                        return (
                                            <div key={key} className="bag-item-card">
                                                <div className="bag-thumb">
                                                    {item.image_url ? (
                                                        <img
                                                            src={item.image_url}
                                                            alt={item.name}
                                                        />
                                                    ) : (
                                                        <LuPackage />
                                                    )}
                                                </div>
                                                <div className="bag-item-info">
                                                    <h4 className="bag-item-name">
                                                        {item.name}
                                                    </h4>
                                                    <p className="bag-item-store">
                                                        {item.store_name || "Local Store"}
                                                    </p>
                                                    <p className="bag-item-price">
                                                        {formatINR(item.price)}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="bag-remove-btn"
                                                    onClick={() => handleRemoveBagItem(key)}
                                                    title="Remove from bag"
                                                >
                                                    <LuTrash2 />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}

                    {activeTab === "stores" && (
                        <>
                            {loadingStores ? (
                                <div className="bag-empty">
                                    <p className="bag-empty-text">Loading saved stores...</p>
                                </div>
                            ) : savedStores.length === 0 ? (
                                <div className="bag-empty">
                                    <LuHeart className="bag-empty-icon" />
                                    <p className="bag-empty-title">No saved stores yet</p>
                                    <p className="bag-empty-text">
                                        Tap &ldquo;Save&rdquo; on any shop in Nearby Stores to
                                        pin it here.
                                    </p>
                                </div>
                            ) : (
                                <div className="bag-list">
                                    {savedStores.map((store) => (
                                        <div key={store.store_id} className="bag-item-card">
                                            <div className="bag-item-info">
                                                <h4 className="bag-item-name">
                                                    {store.name}
                                                </h4>
                                                <p className="bag-item-store">
                                                    {store.area || store.city}
                                                    {store.rating ? (
                                                        <>
                                                            {" · "}
                                                            <LuStar className="bag-inline-star" />{" "}
                                                            {store.rating}
                                                        </>
                                                    ) : null}
                                                </p>
                                            </div>
                                            <div className="bag-store-actions">
                                                <button
                                                    type="button"
                                                    className="bag-dir-btn"
                                                    onClick={() => handleDirections(store)}
                                                    title="Directions"
                                                >
                                                    <LuNavigation />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="bag-remove-btn"
                                                    onClick={() =>
                                                        handleUnsaveStore(store.store_id)
                                                    }
                                                    title="Remove store"
                                                >
                                                    <LuTrash2 />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                {activeTab === "bag" && bagItems.length > 0 && (
                    <div className="bag-footer">
                        <div className="bag-total-col">
                            <span className="bag-total-label">Estimated Total</span>
                            <span className="bag-total-value">
                                {formatINR(totalPrice)}
                            </span>
                        </div>
                        <button
                            type="button"
                            className="bag-done-btn"
                            onClick={onClose}
                        >
                            Continue Shopping
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
