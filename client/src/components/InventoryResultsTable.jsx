import { LuPencil, LuPackage, LuExternalLink } from "react-icons/lu";
import "./InventoryResultsTable.css";

function formatINR(price) {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

export default function InventoryResultsTable({
    items = [],
    loading = false,
    lowStockThreshold = 2,
    alertsEnabled = true,
    onEdit,
    onRestock,
}) {
    return (
        <section
            className="irt-card"
            aria-label="Store Inventory Products Table"
        >
            {loading ? (
                <div className="irt-empty">Loading your store products...</div>
            ) : items.length === 0 ? (
                <div className="irt-empty">
                    No matching products found in your store inventory.
                </div>
            ) : (
                <div className="irt-table-scroll">
                    <table className="irt-table">
                        <thead>
                            <tr>
                                <th>Product &amp; Model</th>
                                <th>Category</th>
                                <th>Store Price</th>
                                <th>Available / Booked</th>
                                <th>Status</th>
                                <th className="irt-th-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => {
                                const isOut = item.stock_count === 0;
                                const isLow =
                                    alertsEnabled &&
                                    item.stock_count > 0 &&
                                    item.stock_count <= lowStockThreshold;

                                return (
                                    <tr key={item.inventory_id}>
                                        {/* Product & Model */}
                                        <td>
                                            <div className="irt-prod-cell">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.name}
                                                        className="irt-thumb"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display =
                                                                "none";
                                                        }}
                                                    />
                                                ) : (
                                                    <span
                                                        className="irt-thumb-placeholder"
                                                        aria-hidden="true"
                                                    >
                                                        <LuPackage />
                                                    </span>
                                                )}
                                                <div className="irt-prod-meta">
                                                    <span className="irt-prod-name">
                                                        {item.name}
                                                    </span>
                                                    <span className="irt-prod-model">
                                                        {item.brand
                                                            ? `${item.brand} · `
                                                            : ""}
                                                        Model:{" "}
                                                        {item.model_number ||
                                                            "N/A"}
                                                    </span>
                                                    {item.product_info_by_store && (
                                                        <a
                                                            href={
                                                                item.product_info_by_store
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="irt-store-link"
                                                        >
                                                            <span>
                                                                Store Page
                                                            </span>
                                                            <LuExternalLink />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        {/* Category */}
                                        <td>
                                            <span className="irt-cat-pill">
                                                {item.category}
                                            </span>
                                        </td>

                                        {/* Store Price + Edit Pencil */}
                                        <td>
                                            <div className="irt-price-cell">
                                                <span className="irt-price-val">
                                                    {formatINR(item.price)}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="irt-pencil-btn"
                                                    title="Edit price"
                                                    aria-label={`Edit price for ${item.name}`}
                                                    onClick={() =>
                                                        onEdit && onEdit(item)
                                                    }
                                                >
                                                    <LuPencil />
                                                </button>
                                            </div>
                                            {item.mrp &&
                                                item.mrp > item.price && (
                                                    <span className="irt-mrp">
                                                        MRP{" "}
                                                        {formatINR(item.mrp)}
                                                    </span>
                                                )}
                                        </td>

                                        {/* Available / Booked */}
                                        <td>
                                            <div className="irt-stock-cell">
                                                <div className="irt-stock-top">
                                                    <span
                                                        className={`irt-stock-num ${
                                                            isOut
                                                                ? "out"
                                                                : isLow
                                                                ? "low"
                                                                : ""
                                                        }`}
                                                    >
                                                        {item.stock_count} left
                                                    </span>
                                                    {isLow && (
                                                        <span className="irt-low-badge">
                                                            Low Stock
                                                        </span>
                                                    )}
                                                    {isOut && (
                                                        <span className="irt-out-badge">
                                                            Out of Stock
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="irt-booked-sub">
                                                    {item.booked_count} booked
                                                    right now
                                                </span>
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td>
                                            <span
                                                className={`irt-status-pill ${
                                                    isOut ? "hidden" : "live"
                                                }`}
                                            >
                                                <span
                                                    className="irt-status-dot"
                                                    aria-hidden="true"
                                                />
                                                {isOut
                                                    ? "Hidden from search"
                                                    : "Ready for Pickup"}
                                            </span>
                                        </td>

                                        {/* Actions: Edit | Restock */}
                                        <td className="irt-td-right">
                                            <div className="irt-actions">
                                                <button
                                                    type="button"
                                                    className="irt-link-edit"
                                                    onClick={() =>
                                                        onEdit && onEdit(item)
                                                    }
                                                >
                                                    Edit
                                                </button>
                                                <span className="irt-action-sep">
                                                    |
                                                </span>
                                                <button
                                                    type="button"
                                                    className="irt-link-restock"
                                                    onClick={() =>
                                                        onRestock &&
                                                        onRestock(item)
                                                    }
                                                >
                                                    Restock
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
