const pool = require("../config/db");

/**
 * GET /api/saved-stores/:userId
 * Returns all saved / visited stores for a user joined with `stores`.
 */
async function getSavedStores(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT
                ss.id,
                ss.user_id,
                ss.store_id,
                ss.is_saved,
                ss.has_pickup_privilege,
                ss.last_visited_at,
                s.name,
                s.category,
                s.area,
                s.city,
                s.address,
                s.phone,
                s.opening_hours,
                s.rating,
                s.latitude,
                s.longitude,
                s.is_verified,
                s.has_pickup_counter
            FROM saved_stores ss
            INNER JOIN stores s ON s.id = ss.store_id
            WHERE ss.user_id = $1
            ORDER BY ss.last_visited_at DESC;
        `;

        const { rows } = await pool.query(query, [userId]);
        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getSavedStores:", error);
        return res.status(500).json({ error: "Failed to fetch saved stores" });
    }
}

/**
 * POST /api/saved-stores/toggle
 * Adds a store to saved_stores if not saved yet, or removes it if already saved.
 */
async function toggleSavedStore(req, res) {
    const userId = Number(req.user?.id || req.body?.user_id);
    const storeId = Number(req.body?.store_id);

    if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(storeId) || storeId <= 0) {
        return res.status(400).json({ error: "Valid userId and store_id are required" });
    }

    try {
        const existing = await pool.query(
            `SELECT id FROM saved_stores WHERE user_id = $1 AND store_id = $2`,
            [userId, storeId]
        );

        if (existing.rows.length > 0) {
            await pool.query(
                `DELETE FROM saved_stores WHERE user_id = $1 AND store_id = $2`,
                [userId, storeId]
            );
            return res.status(200).json({ saved: false, store_id: storeId });
        }

        await pool.query(
            `INSERT INTO saved_stores (user_id, store_id, is_saved, has_pickup_privilege)
             VALUES ($1, $2, true, true)`,
            [userId, storeId]
        );

        return res.status(201).json({ saved: true, store_id: storeId });
    } catch (error) {
        console.error("Error in toggleSavedStore:", error);
        return res.status(500).json({ error: "Failed to update saved store" });
    }
}

module.exports = {
    getSavedStores,
    toggleSavedStore,
};
