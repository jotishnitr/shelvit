const pool = require("../config/db");

/**
 * GET /api/radar/:userId
 * Returns all price & stock alert rows from the `radar` table for a user.
 */
async function getRadarAlerts(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT
                r.id,
                r.user_id,
                r.product_id,
                r.product_name,
                r.store_name,
                r.distance_km,
                r.badge_text,
                r.badge_type,
                r.details_text,
                r.stock_note,
                r.price_drop_amount,
                r.target_price,
                r.image_url,
                r.created_at,
                s.id AS store_id,
                si.id AS inventory_id,
                si.stock_count
            FROM radar r
            LEFT JOIN stores s
                ON LOWER(TRIM(s.name)) = LOWER(TRIM(r.store_name))
            LEFT JOIN store_inventory si
                ON si.store_id = s.id AND si.product_id = r.product_id
            WHERE r.user_id = $1
            ORDER BY r.created_at DESC;
        `;

        const { rows } = await pool.query(query, [userId]);
        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getRadarAlerts:", error);
        return res.status(500).json({ error: "Failed to fetch radar alerts" });
    }
}

module.exports = {
    getRadarAlerts,
};
