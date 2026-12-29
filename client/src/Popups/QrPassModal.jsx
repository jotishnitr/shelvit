import { QRCodeSVG } from "qrcode.react";
import { LuX, LuStore, LuMapPin, LuCopy, LuCheck } from "react-icons/lu";
import { useState } from "react";
import "./QrPassModal.css";

export default function QrPassModal({ booking, onClose }) {
    const [copied, setCopied] = useState(false);

    if (!booking) return null;

    // Extract clean code (e.g. "ZLM-6126") for the QR payload
    const rawCode =
        booking.bookingCode ||
        String(booking.id || "").trim() ||
        String(booking.passCode || "").replace(/^BOOKING\s*#/i, "").trim();

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(rawCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    }

    return (
        <div
            className="qpm-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`QR Pickup Pass for ${rawCode}`}
            onClick={onClose}
        >
            <div className="qpm-modal" onClick={(e) => e.stopPropagation()}>
                <header className="qpm-header">
                    <div>
                        <h2 className="qpm-title">Digital Pickup Pass</h2>
                        <p className="qpm-subtitle">
                            Show this QR code or Booking ID at the counter
                        </p>
                    </div>
                    <button
                        type="button"
                        className="qpm-close-btn"
                        onClick={onClose}
                        aria-label="Close QR pass"
                    >
                        <LuX />
                    </button>
                </header>

                {/* Pure white QR container so scanners read cleanly in both light & dark mode */}
                <div className="qpm-qr-box">
                    <QRCodeSVG
                        value={rawCode}
                        size={200}
                        level="M"
                        includeMargin={false}
                        fgColor="#0f172a"
                        bgColor="#ffffff"
                    />
                </div>

                {/* Exact Booking ID */}
                <div className="qpm-code-row">
                    <span className="qpm-code">{rawCode}</span>
                    <button
                        type="button"
                        className="qpm-copy-btn"
                        onClick={handleCopy}
                    >
                        {copied ? <LuCheck /> : <LuCopy />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                </div>

                {/* Product & Store Details */}
                <div className="qpm-details">
                    <p className="qpm-prod-name">{booking.productName}</p>
                    <div className="qpm-detail-row">
                        <LuStore aria-hidden="true" />
                        <span>{booking.storeName}</span>
                    </div>
                    {booking.pickupSpot && (
                        <div className="qpm-detail-row">
                            <LuMapPin aria-hidden="true" />
                            <span>
                                Pickup at: <strong>{booking.pickupSpot}</strong>
                            </span>
                        </div>
                    )}
                    {booking.balancePrice && (
                        <div className="qpm-pay-row">
                            <span>Pay at store</span>
                            <strong>{booking.balancePrice}</strong>
                        </div>
                    )}
                </div>

                <button type="button" className="qpm-done-btn" onClick={onClose}>
                    Done
                </button>
            </div>
        </div>
    );
}
