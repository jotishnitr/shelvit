import {
    LuRefreshCw,
    LuPlus,
    LuPackage,
    LuCircleCheck,
    LuTriangleAlert,
    LuBan,
} from "react-icons/lu";
import "./InventoryStatsHeader.css";

const DEFAULT_STATS = {
    totalProducts: 0,
    totalNote: "Listed in your store",
    inStock: 0,
    availabilityPct: "0.0%",
    lowStock: 0,
    lowStockNote: "1–2 units left · Needs restock",
    outOfStock: 0,
    outOfStockNote: "Hidden from pickup bookings",
};

export default function InventoryStatsHeader({
    stats = DEFAULT_STATS,
    loading = false,
    onSyncPos,
    onAddProduct,
}) {
    return (
        <section
            className="inv-top-section"
            aria-label="Store Inventory Summary"
        >
            {/* Header Row with Title & Action Buttons */}
            <header className="inv-header-row">
                <div className="inv-header-text">
                    <h1 className="inv-page-title">
                        Inventory &amp; Stock Manager
                    </h1>
                    <p className="inv-page-subtitle">
                        Manage your store&apos;s listed products, stock levels,
                        prices, and pickup availability.
                    </p>
                </div>

                <div className="inv-header-actions">
                    <button
                        type="button"
                        className="inv-btn inv-btn-secondary"
                        onClick={onSyncPos}
                    >
                        <LuRefreshCw aria-hidden="true" />
                        <span>Refresh Stock</span>
                    </button>
                    <button
                        type="button"
                        className="inv-btn inv-btn-primary"
                        onClick={onAddProduct}
                    >
                        <LuPlus aria-hidden="true" />
                        <span>Add New Product</span>
                    </button>
                </div>
            </header>

            {/* 4 Inventory KPI Stats Cards */}
            <div className="inv-stats-grid">
                {/* Card 1: Total Listed Products */}
                <article className="inv-stat-card">
                    <div className="inv-stat-top">
                        <span className="inv-stat-label">
                            Total Listed Products
                        </span>
                        <span
                            className="inv-stat-icon inv-icon-teal"
                            aria-hidden="true"
                        >
                            <LuPackage />
                        </span>
                    </div>
                    <div className="inv-stat-value">
                        {loading ? "—" : stats.totalProducts}
                    </div>
                    <p className="inv-stat-note">
                        <span className="inv-sync-dot" aria-hidden="true" />
                        {stats.totalNote}
                    </p>
                </article>

                {/* Card 2: In Stock & Ready to Book */}
                <article className="inv-stat-card">
                    <div className="inv-stat-top">
                        <span className="inv-stat-label">
                            In Stock &amp; Ready to Book
                        </span>
                        <span
                            className="inv-stat-icon inv-icon-teal"
                            aria-hidden="true"
                        >
                            <LuCircleCheck />
                        </span>
                    </div>
                    <div className="inv-stat-value">
                        {loading ? "—" : stats.inStock}
                    </div>
                    <p className="inv-stat-note">
                        <span className="inv-pct-pill">
                            {loading ? "…" : stats.availabilityPct}
                        </span>
                        <span>of your products available</span>
                    </p>
                </article>

                {/* Card 3: Low Stock Warnings */}
                <article className="inv-stat-card">
                    <div className="inv-stat-top">
                        <span className="inv-stat-label">
                            Low Stock Warnings
                        </span>
                        <span
                            className="inv-stat-icon inv-icon-amber"
                            aria-hidden="true"
                        >
                            <LuTriangleAlert />
                        </span>
                    </div>
                    <div className="inv-stat-value inv-val-amber">
                        {loading ? "—" : stats.lowStock}
                    </div>
                    <p className="inv-stat-note inv-note-amber">
                        {stats.lowStockNote}
                    </p>
                </article>

                {/* Card 4: Out of Stock */}
                <article className="inv-stat-card">
                    <div className="inv-stat-top">
                        <span className="inv-stat-label">Out of Stock</span>
                        <span
                            className="inv-stat-icon inv-icon-red"
                            aria-hidden="true"
                        >
                            <LuBan />
                        </span>
                    </div>
                    <div className="inv-stat-value inv-val-red">
                        {loading ? "—" : stats.outOfStock}
                    </div>
                    <p className="inv-stat-note">{stats.outOfStockNote}</p>
                </article>
            </div>
        </section>
    );
}
