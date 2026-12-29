const pool = require("../config/db");

/**
 * GET /api/partner/stock-alerts
 * Optional query params:
 *   - ?storeId=<id>       Filter to a specific store owned by the partner
 *   - ?threshold=<num>    Low-stock cutoff (default: 2)
 *
 * Uses `store_inventory` to return:
 *   1. Low-stock / out-of-stock items for the logged-in store partner
 *   2. Active listing summary (total SKUs, in-stock count, out-of-stock count)
 */
const getStockAlerts = async (req, res) => {
    const ownerId = req.user?.id;
    if (!ownerId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    let storeId = null;
    if (req.query.storeId !== undefined && req.query.storeId !== "") {
        const parsed = Number(req.query.storeId);
        if (!Number.isInteger(parsed) || parsed <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid storeId query parameter",
            });
        }
        storeId = parsed;
    }

    const parsedThreshold = Number(req.query.threshold);
    const threshold =
        Number.isInteger(parsedThreshold) && parsedThreshold >= 0
            ? parsedThreshold
            : 2;

    try {
        const lowStockQuery = `
            SELECT
                si.id AS inventory_id,
                si.product_id,
                si.store_id,
                si.stock_count,
                si.price,
                p.name AS product_name,
                p.model_number AS sku,
                s.name AS store_name
            FROM store_inventory si
            INNER JOIN stores s ON s.id = si.store_id
            INNER JOIN products p ON p.id = si.product_id
            WHERE s.owner_id = $1
              AND ($2::int IS NULL OR s.id = $2)
              AND si.stock_count <= $3
            ORDER BY si.stock_count ASC, p.name ASC
            LIMIT 5;
        `;

        const summaryQuery = `
            SELECT
                COUNT(si.id)::int AS total_listings,
                COUNT(si.id) FILTER (WHERE si.stock_count > 0)::int AS in_stock_count,
                COUNT(si.id) FILTER (WHERE si.stock_count = 0)::int AS out_of_stock_count,
                COUNT(si.id) FILTER (WHERE si.stock_count > 0 AND si.stock_count <= $3)::int AS low_stock_count
            FROM store_inventory si
            INNER JOIN stores s ON s.id = si.store_id
            WHERE s.owner_id = $1
              AND ($2::int IS NULL OR s.id = $2);
        `;

        const [lowStockRes, summaryRes] = await Promise.all([
            pool.query(lowStockQuery, [ownerId, storeId, threshold]),
            pool.query(summaryQuery, [ownerId, storeId, threshold]),
        ]);

        const summary = summaryRes.rows[0] || {
            total_listings: 0,
            in_stock_count: 0,
            out_of_stock_count: 0,
            low_stock_count: 0,
        };

        return res.status(200).json({
            success: true,
            threshold,
            lowStockItems: lowStockRes.rows.map((row) => ({
                inventoryId: row.inventory_id,
                productId: row.product_id,
                storeId: row.store_id,
                storeName: row.store_name,
                productName: row.product_name,
                sku: row.sku || "N/A",
                stockCount: Number(row.stock_count),
                price: Number(row.price),
            })),
            summary: {
                totalListings: summary.total_listings,
                inStockCount: summary.in_stock_count,
                lowStockCount: summary.low_stock_count,
                outOfStockCount: summary.out_of_stock_count,
            },
        });
    } catch (error) {
        console.error("Error in getStockAlerts:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch low-stock alerts",
        });
    }
};

module.exports = { getStockAlerts };
