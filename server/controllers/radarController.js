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
                id,
                user_id,
                product_id,
                product_name,
                store_name,
                distance_km,
                badge_text,
                badge_type,
                details_text,
                stock_note,
                price_drop_amount,
                target_price,
                image_url,
                created_at
            FROM radar
            WHERE user_id = $1
            ORDER BY created_at DESC;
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
