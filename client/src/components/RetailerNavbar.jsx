import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePartnerStore } from "../context/PartnerStoreContext";
import NotificationBell from "./NotificationBell";
import AddStoreModal from "../Popups/AddStoreModal";
import EditProfileModal from "../Popups/EditProfileModal";
import "./Navbar.css";
import "./RetailerNavbar.css";
import {
    LuLayoutGrid,
    LuPackage,
    LuClipboardCheck,
    LuStore,
    LuMoon,
    LuSun,
    LuLogOut,
    LuUser,
    LuMapPin,
    LuShieldCheck,
    LuPlus,
    LuPencil,
    LuInbox,
} from "react-icons/lu";
import { IoChevronDown } from "react-icons/io5";
import { FiMenu, FiX } from "react-icons/fi";

const DEFAULT_NAV_ITEMS = [
    {
        id: "operations",
        label: "Operations",
        icon: LuLayoutGrid,
        path: "/partner/dashboard",
    },
    {
        id: "inventory",
        label: "Inventory & POS",
        icon: LuPackage,
        path: "/partner/inventory",
    },
    {
        id: "pickups",
        label: "Pickup Holds",
        icon: LuClipboardCheck,
        path: "/partner/pickups",
    },
    {
        id: "requests",
        label: "Requests",
        icon: LuInbox,
        path: "/partner/requests",
    },
];

const RetailerNavbar = ({
    theme = "light",
    onToggleTheme,
    activeTab: activeTabProp,
    onTabChange,
    storeName = "Select Store",
    storeCity = "Vijayawada",
    stores = [],
    onSelectStore,
    syncStatus = "Live",
    syncPercent = "99.98%",
    notificationCount = 2,
}) => {
    const location = useLocation();
    const navigate = useNavigate();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isStoreMenuOpen, setIsStoreMenuOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [isAddStoreOpen, setIsAddStoreOpen] = useState(false);

    const {
        ownedStores,
        activeStore,
        setActiveStore,
        reloadStores,
    } = usePartnerStore();

    const storeMenuRef = useRef(null);
    const profileMenuRef = useRef(null);

    const { user: savedUser, clearUser } = useAuth();

    const displayName = savedUser?.name || "Store Partner";
    const displayEmail = savedUser?.email || "Not signed in";
    const displayRole =
        savedUser?.role === "partner" ? "Store Manager" : "Partner Account";
    const userId = savedUser?.id;

    const initials = displayName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    const derivedActiveTab =
        activeTabProp ||
        (location.pathname.includes("/inventory")
            ? "inventory"
            : location.pathname.includes("/pickups")
            ? "pickups"
            : location.pathname.includes("/requests")
            ? "requests"
            : "operations");

    useEffect(() => {
        function handleClickOutside(e) {
            if (
                storeMenuRef.current &&
                !storeMenuRef.current.contains(e.target)
            ) {
                setIsStoreMenuOpen(false);
            }
            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(e.target)
            ) {
                setIsProfileOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleTabClick = (item) => {
        setIsMobileMenuOpen(false);
        if (onTabChange) {
            onTabChange(item.id);
            return;
        }
        navigate(item.path);
    };

    const handleStorePick = (store) => {
        setActiveStore(store);
        setIsStoreMenuOpen(false);
        if (onSelectStore) {
            onSelectStore(store);
        }
    };

    function handleStoreAdded(newStore) {
        reloadStores(newStore?.id ?? null);
    }

    async function handleLogout() {
        setIsProfileOpen(false);
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
            });
        } catch (error) {
            console.error("Partner logout error:", error);
        } finally {
            clearUser();
            navigate("/partner/login");
        }
    }

    const displayedStores = ownedStores.length > 0 ? ownedStores : stores;
    const displayStoreName = activeStore?.name || storeName;
    const displayStoreCity = activeStore?.city || storeCity;
    const storeLabel = displayStoreCity
        ? `${displayStoreName} · ${displayStoreCity}`
        : displayStoreName;

    return (
        <header className="navbar-header rnav-header">
            <nav
                className="navbar-container rnav-container"
                aria-label="Retailer Partner Navigation"
            >
                {/* Left: Brand Logo, Title & Partner Badge */}
                <a
                    href="/partner/dashboard"
                    className="nav-logo-title-container"
                    onClick={(e) => {
                        e.preventDefault();
                        handleTabClick(DEFAULT_NAV_ITEMS[0]);
                    }}
                >
                    <img
                        src="/icon.png"
                        alt="Shelvit Logo"
                        className="navLogo"
                    />
                    <div className="nav-title-container">
                        <div className="rnav-brand-row">
                            <h1 className="navbar-title-container">Shelvit</h1>
                            <span className="rnav-partner-badge">
                                Partner Portal
                            </span>
                        </div>
                        <p className="navbar-subtitle-container">
                            Retailer Operations Console
                        </p>
                    </div>
                </a>

                {/* Center: Retailer Navigation Tabs */}
                <div
                    className={`nav-links-container rnav-links-container ${
                        isMobileMenuOpen ? "open" : ""
                    }`}
                >
                    <ul className="nav-links-list rnav-links-list">
                        {DEFAULT_NAV_ITEMS.map((item) => {
                            const IconComponent = item.icon;
                            const isActive = derivedActiveTab === item.id;
                            return (
                                <li
                                    key={item.id}
                                    className={`nav-link ${
                                        isActive ? "active" : ""
                                    }`}
                                >
                                    <button
                                        type="button"
                                        className="nav-link-btn rnav-link-btn"
                                        onClick={() => handleTabClick(item)}
                                        aria-current={
                                            isActive ? "page" : undefined
                                        }
                                    >
                                        <IconComponent className="nav-link-icon" />
                                        <span>{item.label}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                {/* Right: Store Switcher, POS Sync Pill, Theme, Bell & Profile */}
                <div className="nav-actions-container rnav-actions-container">
                    {/* Store Selector Pill */}
                    <div className="rnav-store-wrapper" ref={storeMenuRef}>
                        <button
                            type="button"
                            className="nav-location-pill rnav-store-pill"
                            title={storeLabel}
                            onClick={() =>
                                setIsStoreMenuOpen((prev) => !prev)
                            }
                        >
                            <LuStore className="nav-location-icon" />
                            <span className="nav-location-text rnav-store-text">
                                {storeLabel}
                            </span>
                            <IoChevronDown className="nav-chevron-icon" />
                        </button>

                        {isStoreMenuOpen && (
                            <div className="rnav-store-dropdown">
                                <div className="rnav-store-dd-header">
                                    Your Connected Stores
                                </div>
                                {displayedStores.length > 0 ? (
                                    displayedStores.map((store) => (
                                        <button
                                            key={store.id || store.name}
                                            type="button"
                                            className={`rnav-store-dd-item ${
                                                activeStore?.id === store.id
                                                    ? "selected"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                handleStorePick(store)
                                            }
                                        >
                                            <LuStore className="rnav-store-dd-icon" />
                                            <div className="rnav-store-dd-meta">
                                                <span className="rnav-store-dd-name">
                                                    {store.name}
                                                </span>
                                                <span className="rnav-store-dd-city">
                                                    {store.area ||
                                                        store.city ||
                                                        "Store branch"}
                                                </span>
                                            </div>
                                        </button>
                                    ))
                                ) : (
                                    <div className="rnav-store-dd-empty">
                                        <LuMapPin className="rnav-store-dd-icon" />
                                        <span>No store linked yet</span>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    className="rnav-add-store-btn"
                                    onClick={() => {
                                        setIsStoreMenuOpen(false);
                                        setIsAddStoreOpen(true);
                                    }}
                                >
                                    <LuPlus aria-hidden="true" />
                                    <span>Add New Store</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Dark Mode Toggle */}
                    <button
                        type="button"
                        className="nav-icon-btn"
                        onClick={onToggleTheme}
                        aria-label={
                            theme === "dark"
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        title={theme === "dark" ? "Light mode" : "Dark mode"}
                    >
                        {theme === "dark" ? (
                            <LuSun className="icon" />
                        ) : (
                            <LuMoon className="icon" />
                        )}
                    </button>

                    {/* Live Notifications Bell Popup */}
                    <NotificationBell />

                    {/* Partner Profile Dropdown */}
                    <div className="nav-profile-wrapper" ref={profileMenuRef}>
                        <button
                            type="button"
                            className="nav-profile-btn rnav-profile-btn"
                            aria-label="Store partner profile menu"
                            title={displayName}
                            onClick={() => setIsProfileOpen((prev) => !prev)}
                        >
                            <span
                                className="rnav-avatar-initials"
                                aria-hidden="true"
                            >
                                {initials || <LuUser />}
                            </span>
                            <div className="rnav-profile-text">
                                <span className="nav-profile-name rnav-profile-name">
                                    {displayName}
                                </span>
                                <span className="rnav-profile-role">
                                    {displayRole}
                                </span>
                            </div>
                            <IoChevronDown className="nav-chevron-icon" />
                        </button>

                        {isProfileOpen && (
                            <div className="nav-profile-dropdown">
                                <div className="nav-dropdown-header">
                                    <span className="nav-dropdown-name">
                                        {displayName}
                                    </span>
                                    <span className="nav-dropdown-email">
                                        {displayEmail}
                                    </span>
                                </div>

                                <div className="nav-dropdown-details">
                                    <div className="nav-dropdown-detail-row">
                                        <LuShieldCheck className="nav-detail-icon" />
                                        <span>{displayRole}</span>
                                    </div>
                                    <div className="nav-dropdown-detail-row">
                                        <LuStore className="nav-detail-icon" />
                                        <span>{storeLabel}</span>
                                    </div>
                                    {userId && (
                                        <div className="nav-dropdown-detail-row">
                                            <LuUser className="nav-detail-icon" />
                                            <span>Partner ID: #{userId}</span>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="nav-dropdown-edit"
                                    onClick={() => {
                                        setIsProfileOpen(false);
                                        setIsEditProfileOpen(true);
                                    }}
                                >
                                    <LuPencil className="nav-logout-icon" />
                                    <span>Edit Profile</span>
                                </button>

                                <button
                                    type="button"
                                    className="nav-dropdown-logout"
                                    onClick={handleLogout}
                                >
                                    <LuLogOut className="nav-logout-icon" />
                                    <span>Log out</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        className="nav-mobile-toggle"
                        aria-label="Toggle partner navigation menu"
                        onClick={() =>
                            setIsMobileMenuOpen((prev) => !prev)
                        }
                    >
                        {isMobileMenuOpen ? <FiX /> : <FiMenu />}
                    </button>
                </div>
            </nav>

            <AddStoreModal
                isOpen={isAddStoreOpen}
                onClose={() => setIsAddStoreOpen(false)}
                onSuccess={handleStoreAdded}
            />

            <EditProfileModal
                isOpen={isEditProfileOpen}
                onClose={() => setIsEditProfileOpen(false)}
            />
        </header>
    );
};

export default RetailerNavbar;
