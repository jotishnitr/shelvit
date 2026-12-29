const pool = require("../config/db");

// GET /api/partner/inventory-stats?storeId=<id>
// Returns the 4 simple inventory counts for the logged-in store partner,
// filtered to the selected store (if provided) and using its saved threshold.
const getInventoryStats = async (req, res) => {
    const ownerId = req.user.id;
    const rawStoreId = req.query.storeId;
    const storeId =
        rawStoreId !== undefined && rawStoreId !== "" ? Number(rawStoreId) : null;

    if (storeId !== null && (!Number.isInteger(storeId) || storeId <= 0)) {
        return res.status(400).json({ message: "Invalid storeId." });
    }

    try {
        const query = `
            SELECT
                COUNT(si.id)::int AS total_products,
                COUNT(si.id) FILTER (WHERE si.stock_count > 0)::int AS in_stock,
                COUNT(si.id) FILTER (
                    WHERE si.stock_count > 0
                      AND si.stock_count <= COALESCE(s.low_stock_threshold, 2)
                )::int AS low_stock,
                COUNT(si.id) FILTER (WHERE si.stock_count = 0)::int AS out_of_stock,
                COALESCE(MAX(s.low_stock_threshold), 2)::int AS threshold
            FROM stores s
            LEFT JOIN store_inventory si ON si.store_id = s.id
            WHERE s.owner_id = $1
              AND ($2::int IS NULL OR s.id = $2);
        `;

        const { rows } = await pool.query(query, [ownerId, storeId]);
        const row = rows[0] || {};

        const totalProducts = row.total_products || 0;
        const inStock = row.in_stock || 0;
        const lowStock = row.low_stock || 0;
        const outOfStock = row.out_of_stock || 0;
        const threshold = row.threshold || 2;

        const availabilityPct =
            totalProducts > 0
                ? ((inStock / totalProducts) * 100).toFixed(1)
                : "0.0";

        return res.status(200).json({
            totalProducts,
            inStock,
            availabilityPct,
            lowStock,
            outOfStock,
            threshold,
        });
    } catch (error) {
        console.error("Error in getInventoryStats:", error);
        return res.status(500).json({
            message: "Failed to load inventory stats",
        });
    }
};

module.exports = { getInventoryStats };
