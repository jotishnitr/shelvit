import React from "react";
import "./WelcomeHeader.css";
import { LuShieldCheck } from "react-icons/lu";

export default function WelcomeHeader({
    userName = "User",
    city = "Your City",
    focusAreas = "nearby verified stores",
    lastSync = "4m ago"
}) {
    return (
        <div className="welcomeHeader-container">
            <div className="geolocation-tag-sync-container">
                <div className="geolocation-tag-container">
                    <div className="geolocation-dot">•</div>
                    <div className="geolocation-text">Live Geolocation Active</div>
                </div>

                <div className="sync-container">
                    Verified Store API Sync: {lastSync}
                </div>
            </div>

            <div className="user-greeting-container">
                Welcome back, {userName}
            </div>

            <div className="market-focus-banner-guarantee-container">
                <div className="market-focus-banner">
                    Shopping in <strong className="location-bold">{city}</strong> · Focused on {focusAreas}
                </div>
                <div className="guarantee-banner-container">
                    <div className="guarantee-icon">
                        <LuShieldCheck />
                    </div>
                    <div className="guarantee-text">Zero-Walkaway Guarantee Active</div>
                </div>
            </div>
        </div>
    );
}
