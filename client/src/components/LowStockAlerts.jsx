import {
    LuBell,
    LuTriangleAlert,
    LuCircleCheck,
    LuArrowRight,
} from "react-icons/lu";
import "./LowStockAlerts.css";

export default function LowStockAlerts({
    items = [],
    summary = { totalListings: 0, inStockCount: 0 },
    loading = false,
    onAction,
}) {
    function handleAction(item) {
        if (onAction) {
            onAction(item);
        }
    }

    return (
        <aside
            className="lsa-card"
            aria-label="Low-Stock and Inventory Alerts"
        >
            <header className="lsa-header">
                <LuBell className="lsa-header-icon" aria-hidden="true" />
                <h2 className="lsa-title">Low-Stock &amp; Inventory Alerts</h2>
            </header>

            <div className="lsa-list">
                {loading ? (
                    <div className="lsa-empty">Checking store stock...</div>
                ) : (
                    <>
                        {items.map((item) => {
                            const isOut = item.stockCount === 0;
                            return (
                                <article
                                    key={item.inventoryId}
                                    className={`lsa-alert-box ${
                                        isOut ? "critical" : "warning"
                                    }`}
                                >
                                    <div className="lsa-alert-top">
                                        <LuTriangleAlert
                                            className="lsa-alert-icon"
                                            aria-hidden="true"
                                        />
                                        <p className="lsa-alert-text">
                                            <strong>{item.productName}:</strong>{" "}
                                            {isOut
                                                ? "Out of stock"
                                                : `${item.stockCount} ${
                                                      item.stockCount === 1
                                                          ? "unit"
                                                          : "units"
                                                  } remaining`}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="lsa-alert-link"
                                        onClick={() => handleAction(item)}
                                    >
                                        <span>Update Stock</span>
                                        <LuArrowRight aria-hidden="true" />
                                    </button>
                                </article>
                            );
                        })}

                        {/* Healthy Inventory Summary Card */}
                        <article className="lsa-health-box">
                            <LuCircleCheck
                                className="lsa-health-icon"
                                aria-hidden="true"
                            />
                            <p className="lsa-health-text">
                                Inventory sync healthy ·{" "}
                                <strong>
                                    {summary.totalListings}{" "}
                                    {summary.totalListings === 1
                                        ? "SKU"
                                        : "SKUs"}{" "}
                                    active
                                </strong>
                                {summary.inStockCount !== undefined && (
                                    <span className="lsa-health-sub">
                                        {" "}
                                        ({summary.inStockCount} in stock)
                                    </span>
                                )}
                            </p>
                        </article>
                    </>
                )}
            </div>
        </aside>
    );
}
