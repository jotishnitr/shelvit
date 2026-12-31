import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Navbar.css";
import { LuLayoutGrid, LuMoon, LuSun, LuLogOut, LuMapPin, LuUser, LuShoppingBag, LuPencil } from "react-icons/lu";
import { apiFetch } from "../utils/apiFetch";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import SavedBagModal from "../Popups/SavedBagModal";
import EditProfileModal from "../Popups/EditProfileModal";
import {
    IoSearchOutline,
    IoStorefrontOutline,
    IoLocationSharp,
    IoChevronDown,
    IoBookmarkOutline,
} from "react-icons/io5";
import { FiMenu, FiX } from "react-icons/fi";
import RadiusSelector from "../Popups/RadiusSelector";

const Navbar = ({ theme = "light", onToggleTheme }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const activeTab =
        location.pathname === "/search-products"
            ? "search-products"
            : location.pathname === "/nearby-stores"
            ? "nearby-stores"
            : "dashboard";
    const [isLocationOpen, setIsLocationOpen] = useState(false);
    const [selectedCity, setSelectedCity] = useState("Your City");
    const [selectedRadius, setSelectedRadius] = useState(10);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
    const [isBagOpen, setIsBagOpen] = useState(false);
    const [bagCount, setBagCount] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("shelvit-bag") || "[]").length;
        } catch {
            return 0;
        }
    });

    useEffect(() => {
        function syncBagCount() {
            try {
                const items = JSON.parse(localStorage.getItem("shelvit-bag") || "[]");
                setBagCount(items.length);
            } catch {
                setBagCount(0);
            }
        }
        window.addEventListener("shelvit-bag-updated", syncBagCount);
        return () => window.removeEventListener("shelvit-bag-updated", syncBagCount);
    }, []);

    const { user: authUser, isSignedIn, clearUser } = useAuth();
    const [profile, setProfile] = useState(authUser);

    useEffect(() => {
        setProfile(authUser);
    }, [authUser]);

    const displayName = profile?.name || "User";
    const displayEmail = profile?.email || "Not signed in";
    const displayAddress = profile?.address || "No address saved yet";
    const userId = profile?.id;

    async function handleLogout() {
        setIsProfileOpen(false);
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
            });
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            clearUser();
            navigate("/login");
        }
    }

    // Load profile details & saved location from backend on mount
    useEffect(() => {
        if (!isSignedIn || !userId) return;

        async function fetchProfile() {
            try {
                const response = await apiFetch(
                    `/api/users/${userId}/profile`
                );
                if (!response.ok) return;
                const data = await response.json();
                setProfile(data);
                if (data.city) setSelectedCity(data.city);
                if (data.search_radius_km) setSelectedRadius(data.search_radius_km);
            } catch (error) {
                console.error("Error loading user profile:", error);
            }
        }
        fetchProfile();
    }, [isSignedIn, userId]);

    async function handleApplyLocation(city, radius, locationDetails = {}) {
        if (!isSignedIn || !userId) {
            navigate("/login");
            return;
        }

        setSelectedCity(city);
        setSelectedRadius(radius);

        try {
            const response = await apiFetch(
                `/api/users/${userId}/location`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        city,
                        search_radius_km: radius,
                        latitude: locationDetails.latitude ?? null,
                        longitude: locationDetails.longitude ?? null,
                        address: locationDetails.address ?? null,
                    }),
                }
            );
            if (response.ok) {
                const updated = await response.json();
                setProfile((prev) => ({ ...(prev || {}), ...updated }));
            } else {
                console.error("Failed to save location to database");
            }
        } catch (error) {
            console.error("Error saving location:", error);
        }
    }

    const handleTabClick = (tabId) => {
        setIsMobileMenuOpen(false);
        if (
            (tabId === "search-products" || tabId === "nearby-stores") &&
            !isSignedIn
        ) {
            navigate("/login");
            return;
        }
        const path =
            tabId === "search-products"
                ? "/search-products"
                : tabId === "nearby-stores"
                ? "/nearby-stores"
                : "/dashboard";
        navigate(path);
    };



    const navItems = [
        {
            id: "dashboard",
            label: "Dashboard",
            icon: LuLayoutGrid,
            href: "/dashboard",
        },
        {
            id: "search-products",
            label: "Search Products",
            icon: IoSearchOutline,
            href: "/search-products",
        },
        {
            id: "nearby-stores",
            label: "Nearby Stores",
            icon: IoStorefrontOutline,
            href: "/nearby-stores",
        },
    ];

    return (
        <header className="navbar-header">
            <nav className="navbar-container" aria-label="Main Navigation">
                {/* Left: Brand Logo & Title */}
                <a
                    href="/dashboard"
                    className="nav-logo-title-container"
                    onClick={(e) => {
                        e.preventDefault();
                        handleTabClick("dashboard");
                    }}
                >
                    <img
                        src="/icon.png"
                        alt="Shelvit Logo"
                        className="navLogo"
                    />
                    <div className="nav-title-container">
                        <h1 className="navbar-title-container">Shelvit</h1>
                        <p className="navbar-subtitle-container">
                            Find It. Reserve It. Buy It Locally.
                        </p>
                    </div>
                </a>

                {/* Center: Navigation Links / Tabs */}
                <div className={`nav-links-container ${isMobileMenuOpen ? "open" : ""}`}>
                    <ul className="nav-links-list">
                        {navItems.map((item) => {
                            const IconComponent = item.icon;
                            const isActive = activeTab === item.id;
                            return (
                                <li
                                    key={item.id}
                                    className={`nav-link ${isActive ? "active" : ""}`}
                                >
                                    <button
                                        type="button"
                                        className="nav-link-btn"
                                        onClick={() => handleTabClick(item.id)}
                                        aria-current={isActive ? "page" : undefined}
                                    >
                                        <IconComponent className="nav-link-icon" />
                                        <span>{item.label}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                {/* Right: Location, Notifications, Bookmarks & Profile */}
                <div className="nav-actions-container">
                    {/* Location Selector Pill */}
                    <button
                        type="button"
                        className="nav-location-pill"
                        title="Change Location"
                        onClick={() => setIsLocationOpen(true)}
                    >
                        <IoLocationSharp className="nav-location-icon" />
                        <span className="nav-location-text">
                            {selectedCity} · {selectedRadius} km radius
                        </span>
                        <IoChevronDown className="nav-chevron-icon" />
                    </button>

                    {/* Dark Mode Toggle Button */}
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

                    {/* Shopping Bag & Saved Stores */}
                    <button
                        type="button"
                        className="nav-icon-btn"
                        aria-label="My Bag and Saved Stores"
                        title="My Bag & Saved Stores"
                        onClick={() => {
                            if (!isSignedIn) {
                                navigate("/login");
                                return;
                            }
                            setIsBagOpen(true);
                        }}
                    >
                        <LuShoppingBag className="icon" />
                        {bagCount > 0 && (
                            <span className="nav-bag-badge">{bagCount}</span>
                        )}
                    </button>

                    {/* Auth Buttons (guest) or Profile Dropdown (signed in) */}
                    {!isSignedIn ? (
                        <div className="nav-auth-btns">
                            <button
                                type="button"
                                className="nav-signin-btn"
                                onClick={() => navigate("/login")}
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                className="nav-register-btn"
                                onClick={() => navigate("/register")}
                            >
                                Register
                            </button>
                        </div>
                    ) : (
                    <div className="nav-profile-wrapper">
                        <button
                            type="button"
                            className="nav-profile-btn"
                            aria-label="User profile menu"
                            title={displayName}
                            onClick={() => setIsProfileOpen((prev) => !prev)}
                        >
                            <span className="nav-avatar-icon" aria-hidden="true">
                                <LuUser />
                            </span>
                            <span className="nav-profile-name">{displayName}</span>
                            <IoChevronDown className="nav-chevron-icon" />
                        </button>

                        {isProfileOpen && (
                            <div className="nav-profile-dropdown">
                                <div className="nav-dropdown-header">
                                    <span className="nav-dropdown-name">{displayName}</span>
                                    <span className="nav-dropdown-email">
                                        {displayEmail}
                                    </span>
                                </div>

                                <div className="nav-dropdown-details">
                                    <div className="nav-dropdown-detail-row">
                                        <LuUser className="nav-detail-icon" />
                                        <span>
                                            {userId ? `Member ID: #${userId}` : "Guest session"}
                                        </span>
                                    </div>
                                    <div className="nav-dropdown-detail-row">
                                        <LuMapPin className="nav-detail-icon" />
                                        <span>
                                            {selectedCity} · {selectedRadius} km radius
                                        </span>
                                    </div>
                                    <p className="nav-dropdown-address">
                                        {displayAddress}
                                    </p>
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
                    )}

                    {/* Mobile Menu Toggle Button */}
                    <button
                        type="button"
                        className="nav-mobile-toggle"
                        aria-label="Toggle navigation menu"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    >
                        {isMobileMenuOpen ? <FiX /> : <FiMenu />}
                    </button>
                </div>
            </nav>

            <RadiusSelector
                isOpen={isLocationOpen}
                onClose={() => setIsLocationOpen(false)}
                selectedCity={selectedCity}
                selectedRadius={selectedRadius}
                onApply={handleApplyLocation}
            />

            <SavedBagModal
                isOpen={isBagOpen}
                onClose={() => setIsBagOpen(false)}
                userId={userId}
            />

            <EditProfileModal
                isOpen={isEditProfileOpen}
                onClose={() => setIsEditProfileOpen(false)}
                onSaved={(updatedUser) => {
                    setProfile(updatedUser);
                    if (updatedUser.city) setSelectedCity(updatedUser.city);
                    if (updatedUser.search_radius_km) {
                        setSelectedRadius(Number(updatedUser.search_radius_km));
                    }
                }}
            />
        </header>
    );
};

export default Navbar;