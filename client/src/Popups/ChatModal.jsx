import { useEffect, useRef, useState } from "react";
import {
    LuStore,
    LuBadgeCheck,
    LuX,
    LuSend,
    LuMessageSquare,
} from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import "./ChatModal.css";

const QUICK_REPLIES = [
    "I'm on my way",
    "Extend hold +2h",
    "Check box condition",
];

function formatTime(dateValue) {
    const date = dateValue ? new Date(dateValue) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

function normalizeMessage(msg) {
    return {
        id: msg.id,
        bookingId: msg.booking_id ?? msg.bookingId,
        senderRole: msg.sender_role ?? msg.senderRole,
        senderName: msg.sender_name ?? msg.senderName ?? "User",
        text: msg.text,
        createdAt: msg.created_at ?? msg.createdAt,
    };
}

export default function ChatModal({
    isOpen,
    onClose,
    booking = null,
    currentUser = null,
    messages: externalMessages = null,
    onSendMessage = null,
    role = "user",
}) {
    const [inputText, setInputText] = useState("");
    const [loadedMessages, setLoadedMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const messagesEndRef = useRef(null);

    const bookingId = booking?.bookingId ?? (typeof booking?.id === "number" ? booking.id : null);
    const storeName =
        booking?.storeName || booking?.store_name || (role === "store" ? "Your Store" : "Store");
    const customerName = booking?.customerName || booking?.customer_name || "Customer";
    const passCode =
        booking?.passCode ||
        (booking?.booking_code || booking?.bookingCode
            ? `BOOKING #${booking.booking_code || booking.bookingCode}`
            : "BOOKING");
    const productName = booking?.productName || booking?.product_name || "";
    const pickupSpot =
        booking?.pickupSpot || booking?.pickup_spot || booking?.statusLabel || "Front Counter";

    const activeMessages = externalMessages !== null ? externalMessages : loadedMessages;

    // Fetch message history when chat opens
    useEffect(() => {
        if (!isOpen || !booking) return;
        setInputText("");
        setErrorMsg("");

        if (externalMessages === null && bookingId) {
            setLoading(true);
            apiFetch(`/api/chat/${bookingId}?role=${encodeURIComponent(role)}`)
                .then(async (res) => {
                    if (!res.ok) {
                        const err = await res.json().catch(() => ({}));
                        setErrorMsg(err.error || "Could not load chat history.");
                        setLoadedMessages([]);
                        return;
                    }
                    const rows = await res.json();
                    setLoadedMessages(Array.isArray(rows) ? rows.map(normalizeMessage) : []);
                })
                .catch((err) => {
                    console.error("Error loading chat messages:", err);
                    setErrorMsg("Server is temporarily unavailable. Please try again.");
                })
                .finally(() => setLoading(false));
        }

        function handleKeyDown(e) {
            if (e.key === "Escape" && onClose) onClose();
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, bookingId]);

    // Listen for live WebSocket chat messages
    useEffect(() => {
        if (!isOpen || !bookingId || externalMessages !== null) return;

        function handleIncomingChat(event) {
            const payload = event.detail;
            if (!payload) return;
            if (Number(payload.booking_id) !== Number(bookingId)) return;

            const normalized = normalizeMessage(payload);
            setLoadedMessages((prev) => {
                if (prev.some((m) => String(m.id) === String(normalized.id))) {
                    return prev;
                }
                return [...prev, normalized];
            });
        }

        window.addEventListener("shelvit-chat-message", handleIncomingChat);
        return () => window.removeEventListener("shelvit-chat-message", handleIncomingChat);
    }, [isOpen, bookingId, externalMessages]);

    // Auto-scroll to latest message
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [activeMessages, isOpen]);

    if (!isOpen || !booking) return null;

    async function handleSend(textOverride) {
        const text = (typeof textOverride === "string" ? textOverride : inputText).trim();
        if (!text || sending) return;

        if (onSendMessage) {
            onSendMessage(text, booking);
            setInputText("");
            return;
        }

        if (!bookingId) {
            setErrorMsg("Cannot send message: missing booking ID.");
            return;
        }

        setSending(true);
        setErrorMsg("");

        try {
            const res = await apiFetch(`/api/chat/${bookingId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text,
                    sender_role: role,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setErrorMsg(data.error || "Could not send message.");
                return;
            }

            const normalized = normalizeMessage(data);
            setLoadedMessages((prev) => {
                if (prev.some((m) => String(m.id) === String(normalized.id))) {
                    return prev;
                }
                return [...prev, normalized];
            });
            setInputText("");
        } catch (err) {
            console.error("Error sending chat message:", err);
            setErrorMsg("Server is temporarily unavailable. Please try again.");
        } finally {
            setSending(false);
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        handleSend();
    }

    const headerTitle = role === "store" ? customerName : storeName;

    return (
        <div
            className="chat-modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-modal-store-name"
            onClick={(e) => {
                if (e.target === e.currentTarget && onClose) onClose();
            }}
        >
            <div className="chat-modal-card">
                {/* Header */}
                <div className="chat-modal-header">
                    <div className="chat-header-left">
                        <div className="chat-store-avatar" aria-hidden="true">
                            <LuStore />
                        </div>

                        <div className="chat-header-info">
                            <div className="chat-store-title-row">
                                <h2 id="chat-modal-store-name" className="chat-store-name">
                                    {headerTitle}
                                </h2>
                                {role === "user" && (
                                    <span className="chat-verified-badge">
                                        <LuBadgeCheck className="chat-verified-icon" />
                                        Verified
                                    </span>
                                )}
                            </div>

                            <div className="chat-status-row">
                                <span className="chat-online-dot" aria-hidden="true" />
                                <span>
                                    {role === "store"
                                        ? "Customer Chat"
                                        : "Storekeeper Online"}{" "}
                                    · {pickupSpot}
                                </span>
                            </div>

                            <p className="chat-booking-ref">
                                {passCode}
                                {productName ? ` · ${productName}` : ""}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="chat-close-btn"
                        aria-label="Close chat"
                        onClick={onClose}
                    >
                        <LuX />
                    </button>
                </div>

                {/* Messages */}
                <div className="chat-messages-area">
                    {errorMsg && (
                        <div
                            role="alert"
                            style={{
                                padding: "8px 12px",
                                borderRadius: "8px",
                                backgroundColor: "rgba(239, 68, 68, 0.12)",
                                border: "1px solid rgba(239, 68, 68, 0.3)",
                                color: "#dc2626",
                                fontSize: "12.5px",
                            }}
                        >
                            {errorMsg}
                        </div>
                    )}

                    {loading ? (
                        <div className="chat-empty-state">
                            <p>Loading messages...</p>
                        </div>
                    ) : activeMessages.length === 0 ? (
                        <div className="chat-empty-state">
                            <LuMessageSquare className="chat-empty-icon" />
                            <p>
                                Start a conversation with{" "}
                                {role === "store" ? customerName : storeName}
                            </p>
                        </div>
                    ) : (
                        activeMessages.map((msg) => {
                            const isMine = msg.senderRole === role;
                            return (
                                <div
                                    key={msg.id}
                                    className={`chat-message-group ${
                                        isMine ? "is-mine" : "is-other"
                                    }`}
                                >
                                    <div className="chat-message-row">
                                        {!isMine && (
                                            <div className="chat-msg-avatar" aria-hidden="true">
                                                <LuMessageSquare />
                                            </div>
                                        )}
                                        <div
                                            className={`chat-bubble ${
                                                isMine ? "chat-bubble-mine" : "chat-bubble-other"
                                            }`}
                                        >
                                            {msg.text}
                                        </div>
                                    </div>
                                    <span className="chat-message-meta">
                                        {msg.senderName} · {formatTime(msg.createdAt)}
                                    </span>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Quick Replies */}
                {role === "user" && (
                    <div className="chat-quick-replies">
                        {QUICK_REPLIES.map((chip) => (
                            <button
                                key={chip}
                                type="button"
                                className="chat-quick-chip"
                                onClick={() => setInputText(chip)}
                            >
                                {chip}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input Bar */}
                <form className="chat-input-bar" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        className="chat-text-input"
                        placeholder={
                            role === "store"
                                ? `Reply to ${customerName}...`
                                : `Message ${storeName}...`
                        }
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="chat-send-btn"
                        disabled={!inputText.trim() || sending}
                    >
                        <span>{sending ? "Sending..." : "Send"}</span>
                        <LuSend className="chat-send-icon" />
                    </button>
                </form>
            </div>
        </div>
    );
}
