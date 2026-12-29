import { useEffect, useRef, useState } from "react";
import { IoNotificationsOutline } from "react-icons/io5";
import {
    LuCheckCheck,
    LuPackageCheck,
    LuTag,
    LuTriangleAlert,
    LuBell,
} from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/apiFetch";
import { onDataRefresh } from "../utils/refreshBus";
import "./NotificationBell.css";

function formatRelativeTime(timestamp) {
    if (!timestamp) return "";
    const diffSec = Math.max(
        0,
        Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000)
    );
    if (diffSec < 60) return "Just now";
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

function NotificationIcon({ type }) {
    if (type === "price_drop") return <LuTag />;
    if (type === "stock") return <LuTriangleAlert />;
    if (type === "booking") return <LuPackageCheck />;
    return <LuBell />;
}

export default function NotificationBell() {
    const { isSignedIn, user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const wrapperRef = useRef(null);

    async function fetchNotifications() {
        if (!isSignedIn) {
            setNotifications([]);
            setUnreadCount(0);
            return;
        }
        setLoading(true);
        try {
            const res = await apiFetch("/api/notifications");
            if (!res.ok) return;
            const data = await res.json();
            setNotifications(data.notifications || []);
            setUnreadCount(Number(data.unreadCount || 0));
        } catch (err) {
            console.error("Error loading notifications:", err);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        return onDataRefresh(() => setRefreshKey((k) => k + 1));
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [isSignedIn, user?.id, refreshKey]);

    useEffect(() => {
        function handleClickOutside(e) {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    function handleToggle() {
        const nextOpen = !isOpen;
        setIsOpen(nextOpen);
        if (nextOpen && isSignedIn) {
            fetchNotifications();
        }
    }

    async function handleMarkAllRead() {
        if (!isSignedIn || unreadCount === 0) return;
        try {
            const res = await apiFetch(
                "/api/notifications/read-all",
                { method: "PATCH" }
            );
            if (!res.ok) return;
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, is_read: true }))
            );
            setUnreadCount(0);
        } catch (err) {
            console.error("Error marking notifications read:", err);
        }
    }

    return (
        <div className="nb-wrapper" ref={wrapperRef}>
            <button
                type="button"
                className="nav-icon-btn"
                aria-label="Notifications"
                title="Notifications"
                onClick={handleToggle}
            >
                <IoNotificationsOutline className="icon" />
                {unreadCount > 0 && (
                    <span className="nav-notification-badge">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="nb-dropdown" role="dialog" aria-label="Notifications">
                    <header className="nb-header">
                        <span className="nb-title">Notifications</span>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                className="nb-mark-btn"
                                onClick={handleMarkAllRead}
                            >
                                <LuCheckCheck aria-hidden="true" />
                                <span>Mark all read</span>
                            </button>
                        )}
                    </header>

                    <div className="nb-list">
                        {!isSignedIn ? (
                            <div className="nb-empty">
                                Sign in to view your notifications.
                            </div>
                        ) : loading && notifications.length === 0 ? (
                            <div className="nb-empty">Loading...</div>
                        ) : notifications.length === 0 ? (
                            <div className="nb-empty">
                                No notifications yet. You&apos;re all caught up!
                            </div>
                        ) : (
                            notifications.map((n) => (
                                <article
                                    key={n.id}
                                    className={`nb-item ${
                                        n.is_read ? "" : "unread"
                                    }`}
                                >
                                    <span
                                        className={`nb-item-icon nb-type-${n.type || "booking"}`}
                                        aria-hidden="true"
                                    >
                                        <NotificationIcon type={n.type} />
                                    </span>
                                    <div className="nb-item-body">
                                        <div className="nb-item-top">
                                            <span className="nb-item-title">
                                                {n.title}
                                            </span>
                                            <span className="nb-item-time">
                                                {formatRelativeTime(n.created_at)}
                                            </span>
                                        </div>
                                        <p className="nb-item-msg">{n.message}</p>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
