const pool = require("../config/db");

/**
 * GET /api/partner/stats
 * Optional query param: ?storeId=<id>
 *
 * Returns real-time KPI stats for the logged-in store partner (req.user.id).
 * Always scoped by stores.owner_id so a partner can only view their own stores.
 */
const getPartnerStats = async (req, res) => {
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

    try {
        const query = `
            SELECT
                COALESCE(SUM(b.advance_paid) FILTER (
                    WHERE b.created_at::date = CURRENT_DATE
                      AND COALESCE(b.status, '') <> 'cancelled'
                ), 0) AS today_revenue,
                COALESCE(SUM(b.advance_paid) FILTER (
                    WHERE b.created_at::date = CURRENT_DATE - INTERVAL '1 day'
                      AND COALESCE(b.status, '') <> 'cancelled'
                ), 0) AS yesterday_revenue,
                COUNT(b.id) FILTER (
                    WHERE b.created_at::date = CURRENT_DATE
                      AND COALESCE(b.status, '') <> 'cancelled'
                ) AS today_booking_count,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('ready_for_pickup', 'pending', 'confirmed')
                ) AS active_pickups,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') = 'ready_for_pickup'
                ) AS ready_at_counter,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') IN ('done', 'completed', 'picked_up')
                ) AS completed_pickups,
                COUNT(b.id) FILTER (
                    WHERE COALESCE(b.status, '') <> 'cancelled'
                ) AS total_bookings
            FROM stores s
            LEFT JOIN bookings b ON b.store_id = s.id
            WHERE s.owner_id = $1
              AND ($2::int IS NULL OR s.id = $2);
        `;

        const { rows } = await pool.query(query, [ownerId, storeId]);
        const row = rows[0] || {};

        const todayRevenue = Number(row.today_revenue || 0);
        const yesterdayRevenue = Number(row.yesterday_revenue || 0);
        const totalBookings = Number(row.total_bookings || 0);
        const completedPickups = Number(row.completed_pickups || 0);

        const revenueTrendPct =
            yesterdayRevenue > 0
                ? Number(
                      (
                          ((todayRevenue - yesterdayRevenue) /
                              yesterdayRevenue) *
                          100
                      ).toFixed(1)
                  )
                : todayRevenue > 0
                ? 100
                : 0;

        const conversionRate =
            totalBookings > 0
                ? Number(((completedPickups / totalBookings) * 100).toFixed(1))
                : 0;

        return res.status(200).json({
            success: true,
            stats: {
                todayRevenue,
                yesterdayRevenue,
                revenueTrendPct,
                todayBookingCount: Number(row.today_booking_count || 0),
                activePickups: Number(row.active_pickups || 0),
                readyAtCounter: Number(row.ready_at_counter || 0),
                completedPickups,
                totalBookings,
                conversionRate,
            },
        });
    } catch (error) {
        console.error("Error in getPartnerStats:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch partner dashboard stats",
        });
    }
};

module.exports = { getPartnerStats };
