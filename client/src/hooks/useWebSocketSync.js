import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { usePartnerStore } from "../context/PartnerStoreContext";
import { emitDataRefresh } from "../utils/refreshBus";

function getWebSocketBaseUrl() {
    if (import.meta.env.VITE_WS_URL) {
        return import.meta.env.VITE_WS_URL;
    }

    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
        return "ws://localhost:5000";
    }

    // Deployed on Vercel -> connect directly to Render WebSocket server
    return "wss://shelvit.onrender.com";
}

const BOOKING_WS_EVENTS = new Set([
    "NEW_BOOKING",
    "BOOKING_CONFIRMED",
    "BOOKING_CANCELLED",
    "BOOKING_UPDATED",
    "BOOKING_COMPLETED",
    "BOOKING_EXPIRED",
    "STOCK_UPDATED",
    "BOOKING_PENDING_REQUEST",
    "REQUEST_ACCEPTED",
    "REQUEST_REJECTED",
]);

export function useWebSocketSync() {
    const { user, isSignedIn } = useAuth();
    const { activeStoreId } = usePartnerStore();

    useEffect(() => {
        if (!isSignedIn || !user?.id) return;

        const role = user.role === "partner" ? "store" : "user";
        const targetId = role === "store" ? activeStoreId : user.id;

        if (!targetId) return;

        let ws = null;
        let reconnectTimer = null;
        let isUnmounted = false;

        function connect() {
            if (isUnmounted) return;
            const baseUrl = getWebSocketBaseUrl();
            const wsUrl = `${baseUrl}?role=${encodeURIComponent(role)}&id=${encodeURIComponent(targetId)}`;

            ws = new WebSocket(wsUrl);

            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === "CHAT_MESSAGE" && data.payload) {
                        const msg = data.payload;
                        if (msg.sender_role && msg.sender_role !== role && msg.booking_id) {
                            const storageKey =
                                role === "store"
                                    ? "shelvit-unread-chat-store"
                                    : "shelvit-unread-chat-user";
                            try {
                                const current = JSON.parse(
                                    sessionStorage.getItem(storageKey) || "{}"
                                );
                                const bKey = String(msg.booking_id);
                                current[bKey] = (Number(current[bKey]) || 0) + 1;
                                sessionStorage.setItem(storageKey, JSON.stringify(current));
                            } catch {
                                // Ignore storage errors
                            }
                        }

                        window.dispatchEvent(
                            new CustomEvent("shelvit-chat-message", { detail: msg })
                        );
                    }
                    if (data && BOOKING_WS_EVENTS.has(data.type)) {
                        emitDataRefresh();
                    }
                } catch {
                    // Ignore non-JSON messages
                }
            };

            ws.onclose = () => {
                if (!isUnmounted) {
                    reconnectTimer = setTimeout(connect, 3000);
                }
            };

            ws.onerror = () => {
                if (ws) ws.close();
            };
        }

        connect();

        return () => {
            isUnmounted = true;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (ws) {
                ws.onclose = null;
                ws.close();
            }
        };
    }, [isSignedIn, user?.id, user?.role, activeStoreId]);
}
