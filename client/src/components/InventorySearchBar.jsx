import { LuSearch, LuX } from "react-icons/lu";
import "./InventorySearchBar.css";

export default function InventorySearchBar({
    searchQuery,
    onSearchChange,
    selectedCategory,
    onCategoryChange,
    categories = [],
    activeStatus,
    onStatusChange,
    counts = { all: 0, in_stock: 0, low_stock: 0, out_of_stock: 0 },
}) {
    const statusPills = [
        { id: "all", label: `All Products (${counts.all})` },
        { id: "in_stock", label: `In Stock (${counts.in_stock})` },
        { id: "low_stock", label: `Low Stock (${counts.low_stock})` },
        { id: "out_of_stock", label: `Out of Stock (${counts.out_of_stock})` },
    ];

    return (
        <section className="isb-card" aria-label="Search and filter inventory">
            <div className="isb-top-row">
                <div className="isb-search-wrap">
                    <LuSearch className="isb-search-icon" aria-hidden="true" />
                    <input
                        type="text"
                        className="isb-search-input"
                        placeholder="Search by product name, model number, or brand..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="isb-clear-btn"
                            aria-label="Clear search"
                            onClick={() => onSearchChange("")}
                        >
                            <LuX />
                        </button>
                    )}
                </div>

                <select
                    className="isb-category-select"
                    value={selectedCategory}
                    onChange={(e) => onCategoryChange(e.target.value)}
                    aria-label="Filter by category"
                >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>
            </div>

            <div className="isb-pills" role="tablist" aria-label="Stock filters">
                {statusPills.map((pill) => (
                    <button
                        key={pill.id}
                        type="button"
                        role="tab"
                        aria-selected={activeStatus === pill.id}
                        className={`isb-pill ${
                            activeStatus === pill.id ? "active" : ""
                        }`}
                        onClick={() => onStatusChange(pill.id)}
                    >
                        {pill.label}
                    </button>
                ))}
            </div>
        </section>
    );
}
