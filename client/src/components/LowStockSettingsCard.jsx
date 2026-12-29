import { useEffect, useState } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import "./LowStockSettingsCard.css";

export default function LowStockSettingsCard({
    storeId = null,
    threshold = 2,
    alertsEnabled = true,
    onSaved,
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [draftThreshold, setDraftThreshold] = useState(String(threshold));
    const [draftEnabled, setDraftEnabled] = useState(Boolean(alertsEnabled));
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: "", text: "" });

    useEffect(() => {
        setDraftThreshold(String(threshold));
        setDraftEnabled(Boolean(alertsEnabled));
    }, [threshold, alertsEnabled]);

    async function handleSave(e) {
        e.preventDefault();
        setFeedback({ type: "", text: "" });

        const num = Number(draftThreshold);
        if (!Number.isInteger(num) || num < 1 || num > 100) {
            setFeedback({
                type: "error",
                text: "Enter a number between 1 and 100.",
            });
            return;
        }

        setSaving(true);
        try {
            const response = await apiFetch(
                "/api/partner/stock-settings",
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        storeId,
                        threshold: num,
                        alertsEnabled: draftEnabled,
                    }),
                }
            );
            const data = await response.json();

            if (!response.ok) {
                setFeedback({
                    type: "error",
                    text: data.message || "Could not save settings.",
                });
                return;
            }

            setFeedback({ type: "success", text: "Saved!" });
            setIsEditing(false);
            if (onSaved) {
                onSaved(data.threshold, data.alertsEnabled);
            }
            setTimeout(() => setFeedback({ type: "", text: "" }), 2000);
        } catch (error) {
            console.error("Error saving stock settings:", error);
            setFeedback({
                type: "error",
                text: "Server connection error.",
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <aside className="lss-card" aria-label="Low-Stock Alert Settings">
            <header className="lss-header">
                <h2 className="lss-title">Low-Stock Alert Settings</h2>
                <LuSlidersHorizontal
                    className="lss-header-icon"
                    aria-hidden="true"
                />
            </header>

            {!isEditing ? (
                <>
                    <div className="lss-rows">
                        <div className="lss-row">
                            <span className="lss-label">
                                Warn me at or below
                            </span>
                            <span className="lss-value">
                                {threshold} {threshold === 1 ? "unit" : "units"}
                            </span>
                        </div>
                        <div className="lss-row">
                            <span className="lss-label">Low-stock alerts</span>
                            <span
                                className={`lss-status ${
                                    alertsEnabled ? "on" : "off"
                                }`}
                            >
                                {alertsEnabled ? "ON" : "OFF"}
                            </span>
                        </div>
                    </div>

                    {feedback.text && (
                        <p className={`lss-msg ${feedback.type}`}>
                            {feedback.text}
                        </p>
                    )}

                    <button
                        type="button"
                        className="lss-btn-secondary"
                        onClick={() => {
                            setFeedback({ type: "", text: "" });
                            setIsEditing(true);
                        }}
                    >
                        Change Limit
                    </button>
                </>
            ) : (
                <form className="lss-form" onSubmit={handleSave}>
                    <div className="lss-field">
                        <label htmlFor="lss-limit" className="lss-label">
                            Warn when stock drops to (units)
                        </label>
                        <input
                            id="lss-limit"
                            type="number"
                            min="1"
                            max="100"
                            className="lss-input"
                            value={draftThreshold}
                            onChange={(e) => setDraftThreshold(e.target.value)}
                            required
                        />
                    </div>

                    <label className="lss-toggle-row">
                        <span className="lss-label">Show low-stock alerts</span>
                        <input
                            type="checkbox"
                            checked={draftEnabled}
                            onChange={(e) => setDraftEnabled(e.target.checked)}
                        />
                    </label>

                    {feedback.text && (
                        <p className={`lss-msg ${feedback.type}`}>
                            {feedback.text}
                        </p>
                    )}

                    <div className="lss-actions">
                        <button
                            type="button"
                            className="lss-btn-cancel"
                            onClick={() => {
                                setDraftThreshold(String(threshold));
                                setDraftEnabled(Boolean(alertsEnabled));
                                setFeedback({ type: "", text: "" });
                                setIsEditing(false);
                            }}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="lss-btn-save"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </form>
            )}
        </aside>
    );
}
