import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { LuX, LuQrCode, LuCircleCheck, LuStore, LuUser } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { emitDataRefresh } from "../utils/refreshBus";
import "./QrScannerModal.css";

function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export default function QrScannerModal({ isOpen, onClose, onCompleted }) {
    const scannerRef = useRef(null);
    const [manualCode, setManualCode] = useState("");
    const [verifying, setVerifying] = useState(false);
    const [completing, setCompleting] = useState(false);
    const [verifiedBooking, setVerifiedBooking] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    async function verifyCode(decodedText) {
        const clean = String(decodedText || "").trim();
        if (!clean) return;

        setVerifying(true);
        setErrorMsg("");
        setSuccessMsg("");
        setVerifiedBooking(null);

        try {
            const res = await apiFetch(
                "/api/partner/bookings/verify-qr",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ bookingCode: clean }),
                }
            );
            const data = await res.json();

            if (!res.ok || !data.verified) {
                setErrorMsg(data.message || "Could not verify booking code.");
                return;
            }

            setVerifiedBooking(data.booking);
            setManualCode(data.booking.bookingCode);
        } catch (err) {
            console.error("Error verifying QR code:", err);
            setErrorMsg("Server error. Please try again in a moment.");
        } finally {
            setVerifying(false);
        }
    }

    async function handleAcceptAndComplete() {
        if (!verifiedBooking) return;
        setCompleting(true);
        setErrorMsg("");

        try {
            const res = await apiFetch(
                `/api/partner/bookings/${verifiedBooking.id}/complete`,
                { method: "PATCH" }
            );
            const data = await res.json();

            if (!res.ok) {
                setErrorMsg(data.message || "Could not mark booking as done.");
                return;
            }

            setSuccessMsg(
                data.message ||
                    `Booking #${verifiedBooking.bookingCode} marked as done!`
            );
            emitDataRefresh();
            if (onCompleted) {
                onCompleted(data.booking);
            }
            setTimeout(() => {
                handleClose();
            }, 1000);
        } catch (err) {
            console.error("Error completing booking:", err);
            setErrorMsg("Server error. Please try again in a moment.");
        } finally {
            setCompleting(false);
        }
    }

    function stopScanner() {
        if (scannerRef.current) {
            scannerRef.current.clear().catch(() => {});
            scannerRef.current = null;
        }
    }

    function handleClose() {
        stopScanner();
        setManualCode("");
        setVerifiedBooking(null);
        setErrorMsg("");
        setSuccessMsg("");
        onClose();
    }

    // Initialize html5-qrcode camera scanner when modal opens (and no booking verified yet)
    useEffect(() => {
        if (!isOpen || verifiedBooking || successMsg) {
            stopScanner();
            return;
        }

        const timer = setTimeout(() => {
            const el = document.getElementById("shelvit-qr-reader");
            if (!el) return;

            const scanner = new Html5QrcodeScanner(
                "shelvit-qr-reader",
                {
                    fps: 10,
                    qrbox: { width: 220, height: 220 },
                    rememberLastUsedCamera: true,
                },
                false
            );

            scanner.render(
                (decodedText) => {
                    stopScanner();
                    verifyCode(decodedText);
                },
                () => {
                    // ignore per-frame scan misses
                }
            );

            scannerRef.current = scanner;
        }, 80);

        return () => {
            clearTimeout(timer);
            stopScanner();
        };
    }, [isOpen, verifiedBooking, successMsg]);

    if (!isOpen) return null;

    function handleManualSubmit(e) {
        e.preventDefault();
        stopScanner();
        verifyCode(manualCode);
    }

    return (
        <div
            className="qsm-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Scan Pickup QR"
            onClick={handleClose}
        >
            <div className="qsm-modal" onClick={(e) => e.stopPropagation()}>
                <header className="qsm-header">
                    <div className="qsm-title-wrap">
                        <span className="qsm-icon-box" aria-hidden="true">
                            <LuQrCode />
                        </span>
                        <div>
                            <h2 className="qsm-title">Scan &amp; Verify Pickup QR</h2>
                            <p className="qsm-subtitle">
                                Scan the customer&apos;s QR pass or enter their
                                booking ID below.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="qsm-close-btn"
                        onClick={handleClose}
                        aria-label="Close scanner"
                    >
                        <LuX />
                    </button>
                </header>

                {/* Camera Scanner View */}
                {!verifiedBooking && !successMsg && (
                    <>
                        <div className="qsm-scanner-wrap">
                            <div id="shelvit-qr-reader" />
                        </div>

                        <form
                            className="qsm-manual-form"
                            onSubmit={handleManualSubmit}
                        >
                            <input
                                type="text"
                                className="qsm-input"
                                placeholder="Or type Booking ID (e.g. ZLM-9104)"
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="qsm-verify-btn"
                                disabled={verifying || !manualCode.trim()}
                            >
                                {verifying ? "Checking..." : "Verify"}
                            </button>
                        </form>
                    </>
                )}

                {/* Error Message */}
                {errorMsg && (
                    <div className="qsm-alert qsm-error" role="alert">
                        {errorMsg}
                    </div>
                )}

                {/* Success Message */}
                {successMsg && (
                    <div className="qsm-alert qsm-success" role="status">
                        <LuCircleCheck />
                        <span>{successMsg}</span>
                    </div>
                )}

                {/* Verified Confirmation Step for Storekeeper */}
                {verifiedBooking && !successMsg && (
                    <div className="qsm-verified-box">
                        <div className="qsm-verified-badge">
                            <LuCircleCheck />
                            <span>
                                Code Verified: #{verifiedBooking.bookingCode}
                            </span>
                        </div>

                        <h3 className="qsm-prod-name">
                            {verifiedBooking.productName}
                        </h3>

                        <div className="qsm-info-rows">
                            <div className="qsm-info-row">
                                <LuUser aria-hidden="true" />
                                <span>
                                    Customer:{" "}
                                    <strong>
                                        {verifiedBooking.customerName}
                                    </strong>
                                </span>
                            </div>
                            <div className="qsm-info-row">
                                <LuStore aria-hidden="true" />
                                <span>
                                    {verifiedBooking.pickupSpot} ·{" "}
                                    {verifiedBooking.storeName}
                                </span>
                            </div>
                        </div>

                        <div className="qsm-pay-strip">
                            <span>
                                Advance Paid:{" "}
                                <strong>
                                    {formatINR(verifiedBooking.advancePaid)}
                                </strong>
                            </span>
                            <span>
                                Collect at Counter:{" "}
                                <strong className="qsm-balance">
                                    {formatINR(verifiedBooking.balanceDue)}
                                </strong>
                            </span>
                        </div>

                        <div className="qsm-confirm-actions">
                            <button
                                type="button"
                                className="qsm-btn-cancel"
                                onClick={() => {
                                    setVerifiedBooking(null);
                                    setErrorMsg("");
                                }}
                                disabled={completing}
                            >
                                Scan Again
                            </button>
                            <button
                                type="button"
                                className="qsm-btn-accept"
                                onClick={handleAcceptAndComplete}
                                disabled={completing}
                            >
                                <LuCircleCheck />
                                <span>
                                    {completing
                                        ? "Updating..."
                                        : "Accept & Mark as Done"}
                                </span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
