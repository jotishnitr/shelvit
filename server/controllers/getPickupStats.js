const pool = require("../config/db");

// GET /api/partner/pickup-stats?storeId=<id>
// Returns the 4 live pickup stats for the logged-in store partner (scoped to storeId if provided).
const getPickupStats = async (req, res) => {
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
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('ready_for_pickup', 'pending', 'shelf_check', 'confirmed')
                )::int AS active_bookings,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') = 'ready_for_pickup'
                )::int AS ready_at_counter,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('pending', 'shelf_check')
                )::int AS awaiting_check,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('ready_for_pickup', 'pending', 'shelf_check', 'confirmed')
                      AND b.expires_at IS NOT NULL
                      AND b.expires_at > NOW()
                      AND b.expires_at <= NOW() + INTERVAL '60 minutes'
                )::int AS expiring_soon,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('done', 'completed', 'picked_up')
                      AND b.created_at::date = CURRENT_DATE
                )::int AS completed_today,
                COALESCE(SUM(COALESCE(b.advance_paid, 0) + COALESCE(b.balance_due, 0)) FILTER (
                    WHERE COALESCE(b.status, '') IN ('done', 'completed', 'picked_up')
                      AND b.created_at::date = CURRENT_DATE
                ), 0) AS settled_today,
                COALESCE(SUM(COALESCE(b.advance_paid, 0)) FILTER (
                    WHERE COALESCE(b.status, '') IN ('ready_for_pickup', 'pending', 'shelf_check', 'confirmed')
                ), 0) AS advance_held
            FROM stores s
            LEFT JOIN bookings b ON b.store_id = s.id
            WHERE s.owner_id = $1
              AND ($2::int IS NULL OR s.id = $2);
        `;

        const { rows } = await pool.query(query, [ownerId, storeId]);
        const row = rows[0] || {};

        return res.status(200).json({
            activeBookings: Number(row.active_bookings || 0),
            readyAtCounter: Number(row.ready_at_counter || 0),
            awaitingCheck: Number(row.awaiting_check || 0),
            expiringSoon: Number(row.expiring_soon || 0),
            completedToday: Number(row.completed_today || 0),
            settledToday: Number(row.settled_today || 0),
            advanceHeld: Number(row.advance_held || 0),
        });
    } catch (error) {
        console.error("Error in getPickupStats:", error);
        return res.status(500).json({
            message: "Failed to load pickup stats",
        });
    }
};

module.exports = { getPickupStats };
