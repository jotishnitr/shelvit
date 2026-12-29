import React from "react";
import "./StatsOverview.css";
import {
    LuTimer,
    LuLock,
    LuTarget,
    LuBadgeCheck,
    LuTrendingDown,
} from "react-icons/lu";

export default function StatsOverview({
    holds_count,
    holds_deposits_escrowed,
    products_count,
    retailers_count,
    city,
}) {
    return (
        <section className="stats_overview_card-container" aria-label="Dashboard Summary Cards">
            {/* Card 1: Active Bookings */}
            <div className="stat-card">
                <div className="stat-card-top">
                    <div className="stat-icon-box">
                        <LuTimer className="stat-icon" />
                    </div>
                    <span className="indication_badge badge-warning">1 Expiring Soon</span>
                </div>

                <div className="stat-card-body">
                    <div className="stat-value">{holds_count} Bookings</div>
                    <div className="stat-subtitle text-teal">Ready for Store Pickup</div>
                </div>

                <div className="stat-footnote">Headphones (3h 14m) &amp; Acer Laptop</div>
            </div>

            {/* Card 2: Booking Deposit */}
            <div className="stat-card">
                <div className="stat-card-top">
                    <div className="stat-icon-box">
                        <LuLock className="stat-icon" />
                    </div>
                    <span className="indication_badge badge-info">100% Refundable</span>
                </div>

                <div className="stat-card-body">
                    <div className="stat-value">₹{holds_deposits_escrowed}</div>
                    <div className="stat-subtitle">Booking Deposit Paid</div>
                </div>

                <div className="stat-footnote">Protected by Shelvit Refund Guarantee</div>
            </div>

            {/* Card 3: Tracked Products */}
            <div className="stat-card">
                <div className="stat-card-top">
                    <div className="stat-icon-box">
                        <LuTarget className="stat-icon" />
                    </div>
                    <span className="indication_badge badge-accent">
                        <LuTrendingDown className="badge-trend-icon" />
                        <span>-₹300 Drop</span>
                    </span>
                </div>

                <div className="stat-card-body">
                    <div className="stat-value">{products_count} Products</div>
                    <div className="stat-subtitle">Price &amp; Stock Alerts</div>
                </div>

                <div className="stat-footnote">1 price drop alert today nearby</div>
            </div>

            {/* Card 4: Saved Stores */}
            <div className="stat-card">
                <div className="stat-card-top">
                    <div className="stat-icon-box">
                        <LuBadgeCheck className="stat-icon" />
                    </div>
                    <span className="indication_badge badge-neutral">{city}</span>
                </div>

                <div className="stat-card-body">
                    <div className="stat-value">{retailers_count} Stores</div>
                    <div className="stat-subtitle">Saved &amp; Visited Shops</div>
                </div>

                <div className="stat-footnote">Express counter pickup available</div>
            </div>
        </section>
    );
}
