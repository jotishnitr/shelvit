import { useState } from "react";
import { LuX, LuStore, LuMapPin } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh } from "../utils/refreshBus";
import "./AddProductModal.css";

const STORE_CATEGORIES = [
    "Electronics",
    "Smartphones",
    "Cameras & Audio",
    "Apple Authorised",
    "Appliances",
    "Laptops & Computers",
    "Gaming",
];

const INITIAL_FORM = {
    name: "",
    category: "Electronics",
    area: "",
    city: "Vijayawada",
    address: "",
    phone: "",
    opening_hours: "10:00 AM - 9:00 PM",
    latitude: "",
    longitude: "",
};

export default function AddStoreModal({ isOpen, onClose, onSuccess }) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [locating, setLocating] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    if (!isOpen) return null;

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    function handleCaptureLocation() {
        if (!navigator.geolocation) {
            setErrorMsg("Location capture is not supported in this browser.");
            return;
        }
        setLocating(true);
        setErrorMsg("");
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((prev) => ({
                    ...prev,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                }));
                setLocating(false);
            },
            () => {
                setErrorMsg("Could not get location. Please enter coordinates or leave blank.");
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    function handleClose() {
        setErrorMsg("");
        setSuccessMsg("");
        onClose();
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!form.name.trim() || !form.city.trim() || !form.address.trim()) {
            setErrorMsg("Store name, city, and full address are required.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await apiFetch(
                "/api/partner/stores",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(form),
                }
            );
            const data = await response.json();

            if (!response.ok) {
                setErrorMsg(data.message || "Could not add store.");
                return;
            }

            setSuccessMsg(data.message || "Store added successfully!");
            setForm(INITIAL_FORM);
            emitDataRefresh();
            if (onSuccess) {
                onSuccess(data.store);
            }
            setTimeout(() => {
                setSuccessMsg("");
                onClose();
            }, 800);
        } catch (error) {
            console.error("Add store error:", error);
            setErrorMsg("Server error. Please try again in a moment.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="apm-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Add New Store"
            onClick={handleClose}
        >
            <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
                <header className="apm-header">
                    <div className="apm-title-wrap">
                        <span className="apm-icon-box" aria-hidden="true">
                            <LuStore />
                        </span>
                        <div>
                            <h2 className="apm-title">Add Your Store</h2>
                            <p className="apm-subtitle">
                                Register a new shop under your partner account.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="apm-close-btn"
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        <LuX />
                    </button>
                </header>

                <form className="apm-form" onSubmit={handleSubmit}>
                    <div className="apm-field">
                        <label htmlFor="asm-name" className="apm-label">
                            Store Name *
                        </label>
                        <input
                            id="asm-name"
                            name="name"
                            type="text"
                            className="apm-input"
                            placeholder="e.g. Sri Lakshmi Electronics - MG Road"
                            value={form.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="apm-row-2">
                        <div className="apm-field">
                            <label htmlFor="asm-category" className="apm-label">
                                Category
                            </label>
                            <select
                                id="asm-category"
                                name="category"
                                className="apm-input"
                                value={form.category}
                                onChange={handleChange}
                            >
                                {STORE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="apm-field">
                            <label htmlFor="asm-phone" className="apm-label">
                                Phone Number
                            </label>
                            <input
                                id="asm-phone"
                                name="phone"
                                type="tel"
                                className="apm-input"
                                placeholder="+91 98765 43210"
                                value={form.phone}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="apm-row-2">
                        <div className="apm-field">
                            <label htmlFor="asm-area" className="apm-label">
                                Area / Locality
                            </label>
                            <input
                                id="asm-area"
                                name="area"
                                type="text"
                                className="apm-input"
                                placeholder="e.g. Benz Circle"
                                value={form.area}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="apm-field">
                            <label htmlFor="asm-city" className="apm-label">
                                City *
                            </label>
                            <input
                                id="asm-city"
                                name="city"
                                type="text"
                                className="apm-input"
                                placeholder="e.g. Vijayawada"
                                value={form.city}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="apm-field">
                        <label htmlFor="asm-address" className="apm-label">
                            Full Address *
                        </label>
                        <input
                            id="asm-address"
                            name="address"
                            type="text"
                            className="apm-input"
                            placeholder="Shop no, street, landmark, city, pincode"
                            value={form.address}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="apm-field">
                        <label htmlFor="asm-hours" className="apm-label">
                            Opening Hours
                        </label>
                        <input
                            id="asm-hours"
                            name="opening_hours"
                            type="text"
                            className="apm-input"
                            placeholder="10:00 AM - 9:00 PM"
                            value={form.opening_hours}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="apm-row-2">
                        <div className="apm-field">
                            <label htmlFor="asm-lat" className="apm-label">
                                Latitude (optional)
                            </label>
                            <input
                                id="asm-lat"
                                name="latitude"
                                type="number"
                                step="any"
                                className="apm-input"
                                placeholder="16.5062"
                                value={form.latitude}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="apm-field">
                            <label htmlFor="asm-lng" className="apm-label">
                                Longitude (optional)
                            </label>
                            <input
                                id="asm-lng"
                                name="longitude"
                                type="number"
                                step="any"
                                className="apm-input"
                                placeholder="80.6480"
                                value={form.longitude}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        className="apm-btn apm-btn-cancel"
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "7px",
                            width: "fit-content",
                        }}
                        onClick={handleCaptureLocation}
                        disabled={locating}
                    >
                        <LuMapPin aria-hidden="true" />
                        <span>
                            {locating
                                ? "Capturing Location..."
                                : "Use My Current Location"}
                        </span>
                    </button>

                    {errorMsg && (
                        <div className="apm-alert apm-alert-error" role="alert">
                            {errorMsg}
                        </div>
                    )}
                    {successMsg && (
                        <div
                            className="apm-alert apm-alert-success"
                            role="status"
                        >
                            {successMsg}
                        </div>
                    )}

                    <footer className="apm-footer">
                        <button
                            type="button"
                            className="apm-btn apm-btn-cancel"
                            onClick={handleClose}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="apm-btn apm-btn-submit"
                            disabled={submitting}
                        >
                            {submitting ? "Adding Store..." : "Add Store"}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
