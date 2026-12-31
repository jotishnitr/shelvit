import { useEffect, useState } from "react";
import { LuX, LuUser, LuMail, LuMapPin, LuCompass, LuSave } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { useAuth } from "../context/AuthContext";
import { emitDataRefresh } from "../utils/refreshBus";
import "./EditProfileModal.css";

export default function EditProfileModal({ isOpen, onClose, onSaved }) {
    const { user, setUser } = useAuth();
    const [form, setForm] = useState({
        name: "",
        email: "",
        city: "",
        address: "",
        search_radius_km: "10",
    });
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setError("");
        setSuccessMsg("");

        // Pre-fill immediately from AuthContext
        setForm({
            name: user?.name || "",
            email: user?.email || "",
            city: user?.city || "",
            address: user?.address || "",
            search_radius_km: String(user?.search_radius_km || 10),
        });

        // Also fetch latest details from backend
        if (user?.id) {
            setLoading(true);
            apiFetch(`/api/users/${user.id}/profile`)
                .then(async (res) => {
                    if (!res.ok) return;
                    const data = await res.json();
                    setForm({
                        name: data.name || "",
                        email: data.email || "",
                        city: data.city || "",
                        address: data.address || "",
                        search_radius_km: String(data.search_radius_km || 10),
                    });
                })
                .catch((err) => {
                    console.error("Failed to load profile:", err);
                })
                .finally(() => setLoading(false));
        }
    }, [isOpen, user?.id]);

    if (!isOpen) return null;

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (error) setError("");
        if (successMsg) setSuccessMsg("");
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!form.name.trim()) {
            setError("Please enter your name.");
            return;
        }
        if (!form.email.trim()) {
            setError("Please enter your email address.");
            return;
        }

        const radiusNum = Number(form.search_radius_km);
        if (
            form.search_radius_km !== "" &&
            (Number.isNaN(radiusNum) || radiusNum < 1 || radiusNum > 100)
        ) {
            setError("Search radius must be between 1 and 100 km.");
            return;
        }

        setSaving(true);
        setError("");
        setSuccessMsg("");

        try {
            const response = await apiFetch("/api/users/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name.trim(),
                    email: form.email.trim(),
                    city: form.city.trim(),
                    address: form.address.trim(),
                    search_radius_km:
                        form.search_radius_km === "" ? null : Math.round(radiusNum),
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                setError(data.error || data.message || "Could not update profile.");
                return;
            }

            if (data.user) {
                setUser(data.user);
            }
            setSuccessMsg("Profile updated successfully!");
            emitDataRefresh();
            if (onSaved && data.user) {
                onSaved(data.user);
            }
            setTimeout(() => {
                onClose();
            }, 600);
        } catch (err) {
            console.error("Error updating profile:", err);
            setError("Server is temporarily unavailable. Please try again in a moment.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div
            className="epm-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="epm-title"
            onClick={(e) => {
                if (e.target === e.currentTarget && !saving) onClose();
            }}
        >
            <div className="epm-modal">
                <div className="epm-header">
                    <div>
                        <h2 id="epm-title" className="epm-title">
                            Edit Profile
                        </h2>
                        <p className="epm-subtitle">
                            Update your account details saved in Shelvit
                        </p>
                    </div>
                    <button
                        type="button"
                        className="epm-close-btn"
                        aria-label="Close edit profile modal"
                        onClick={onClose}
                        disabled={saving}
                    >
                        <LuX />
                    </button>
                </div>

                <form className="epm-form" onSubmit={handleSubmit}>
                    {loading && (
                        <p className="epm-loading-note">Loading latest profile...</p>
                    )}

                    <label className="epm-field">
                        <span className="epm-label">
                            <LuUser className="epm-label-icon" />
                            Full Name
                        </span>
                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Enter your full name"
                            required
                            className="epm-input"
                        />
                    </label>

                    <label className="epm-field">
                        <span className="epm-label">
                            <LuMail className="epm-label-icon" />
                            Email Address
                        </span>
                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            required
                            className="epm-input"
                        />
                    </label>

                    <div className="epm-row-two">
                        <label className="epm-field">
                            <span className="epm-label">
                                <LuMapPin className="epm-label-icon" />
                                City
                            </span>
                            <input
                                type="text"
                                name="city"
                                value={form.city}
                                onChange={handleChange}
                                placeholder="e.g. Vijayawada"
                                className="epm-input"
                            />
                        </label>

                        <label className="epm-field">
                            <span className="epm-label">
                                <LuCompass className="epm-label-icon" />
                                Search Radius (km)
                            </span>
                            <input
                                type="number"
                                name="search_radius_km"
                                min="1"
                                max="100"
                                value={form.search_radius_km}
                                onChange={handleChange}
                                className="epm-input"
                            />
                        </label>
                    </div>

                    <label className="epm-field">
                        <span className="epm-label">
                            <LuMapPin className="epm-label-icon" />
                            Address / Area
                        </span>
                        <textarea
                            name="address"
                            value={form.address}
                            onChange={handleChange}
                            placeholder="Enter your locality or full address"
                            rows={2}
                            className="epm-input epm-textarea"
                        />
                    </label>

                    {error && <p className="epm-feedback epm-error">{error}</p>}
                    {successMsg && (
                        <p className="epm-feedback epm-success">{successMsg}</p>
                    )}

                    <div className="epm-actions">
                        <button
                            type="button"
                            className="epm-btn-cancel"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="epm-btn-save"
                            disabled={saving}
                        >
                            <LuSave className="epm-btn-icon" />
                            <span>{saving ? "Saving..." : "Save Changes"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
