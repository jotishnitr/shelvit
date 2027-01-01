const pool = require("../config/db");

/**
 * Get booking summary (total active bookings, total advance paid, expiring soon count)
 * Used by StatsOverview on the dashboard.
 */
async function getBookingSummary(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT
                COUNT(*)::int AS bookings_count,
                COALESCE(SUM(advance_paid), 0)::numeric(10, 2) AS total_advance_paid,
                COUNT(*) FILTER (
                    WHERE expires_at <= NOW() + INTERVAL '6 hours'
                      AND expires_at > NOW()
                )::int AS expiring_soon_count
            FROM bookings
            WHERE user_id = $1
              AND status IN ('ready_for_pickup', 'confirmed', 'shelf_check');
        `;

        const { rows } = await pool.query(query, [userId]);
        return res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error in getBookingSummary:", error);
        return res.status(500).json({ error: "Failed to fetch booking summary" });
    }
}

/**
 * Get all active bookings for a user ordered by soonest expiry.
 * Returns remaining_seconds from PostgreSQL to avoid UTC vs local timezone bugs,
 * plus product_info_by_store from store_inventory when available.
 */
async function getUserBookings(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT
                b.id,
                b.booking_code,
                b.user_id,
                b.product_id,
                b.product_name,
                b.product_edition,
                b.product_image,
                b.store_id,
                b.store_name,
                b.store_distance,
                b.store_address,
                b.pickup_spot,
                b.advance_paid,
                b.balance_due,
                b.mrp,
                b.status,
                COALESCE(b.extended_count, 0)::int AS extended_count,
                b.expires_at,
                b.created_at,
                GREATEST(0, EXTRACT(EPOCH FROM (b.expires_at - NOW())))::int AS remaining_seconds,
                GREATEST(0, EXTRACT(EPOCH FROM (b.expires_at - b.created_at)))::int AS total_duration_seconds,
                si.product_info_by_store
            FROM bookings b
            LEFT JOIN store_inventory si
                ON si.store_id = b.store_id AND si.product_id = b.product_id
            WHERE b.user_id = $1
              AND b.status IN ('ready_for_pickup', 'confirmed', 'shelf_check')
            ORDER BY b.expires_at ASC;
        `;

        const { rows } = await pool.query(query, [userId]);
        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getUserBookings:", error);
        return res.status(500).json({ error: "Failed to fetch user bookings" });
    }
}

/**
 * Extend a booking's expiry time by 2 hours in PostgreSQL.
 * PATCH /api/bookings/:bookingId/extend
 */
async function extendBooking(req, res) {
    const bookingId = Number(req.params.bookingId);
    const userId = Number(req.user?.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: "Valid bookingId is required" });
    }

    try {
        const query = `
            UPDATE bookings
            SET expires_at = GREATEST(expires_at, NOW()) + INTERVAL '2 hours',
                extended_count = COALESCE(extended_count, 0) + 1
            WHERE id = $1
              AND user_id = $2
              AND COALESCE(extended_count, 0) < 1
            RETURNING
                id,
                booking_code,
                expires_at,
                created_at,
                extended_count,
                GREATEST(0, EXTRACT(EPOCH FROM (expires_at - NOW())))::int AS remaining_seconds;
        `;

        const { rows } = await pool.query(query, [bookingId, userId]);
        if (rows.length === 0) {
            const checkRes = await pool.query(
                `SELECT id, COALESCE(extended_count, 0)::int AS extended_count
                 FROM bookings
                 WHERE id = $1 AND user_id = $2`,
                [bookingId, userId]
            );
            if (checkRes.rows.length > 0 && checkRes.rows[0].extended_count >= 1) {
                return res.status(400).json({
                    error: "You have already used your 1 free extension. Please message the store in Chat if you need more time.",
                });
            }
            return res.status(404).json({ error: "Booking not found" });
        }

        return res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error in extendBooking:", error);
        return res.status(500).json({ error: "Failed to extend booking" });
    }
}

/**
 * Create a new booking in PostgreSQL.
 */
async function createBooking(req, res) {
    const userId = Number(req.user?.id || req.body.user_id);
    const {
        product_id = null,
        product_name,
        product_edition = null,
        product_image = null,
        store_id = null,
        store_name,
        store_distance = null,
        store_address = null,
        pickup_spot = "Front Counter",
        advance_paid = 250.0,
        balance_due,
        mrp = null,
        status = "ready_for_pickup",
        hours_valid = 4,
    } = req.body;

    if (!Number.isInteger(userId) || userId <= 0 || !product_name || !store_name || balance_due == null) {
        return res.status(400).json({
            error: "Valid user_id, product_name, store_name, and balance_due are required",
        });
    }

    const bookingCode = `ZLM-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
        const query = `
            INSERT INTO bookings (
                booking_code, user_id, product_id, product_name, product_edition,
                product_image, store_id, store_name, store_distance, store_address,
                pickup_spot, advance_paid, balance_due, mrp, status, expires_at
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, $9, $10,
                $11, $12, $13, $14, $15, NOW() + ($16 || ' hours')::interval
            )
            RETURNING *;
        `;

        const values = [
            bookingCode,
            userId,
            product_id,
            product_name,
            product_edition,
            product_image,
            store_id,
            store_name,
            store_distance,
            store_address,
            pickup_spot,
            advance_paid,
            balance_due,
            mrp,
            status,
            Number(hours_valid) || 4,
        ];

        const { rows } = await pool.query(query, values);
        return res.status(201).json(rows[0]);
    } catch (error) {
        console.error("Error in createBooking:", error);
        return res.status(500).json({ error: "Failed to create booking" });
    }
}

/**
 * Get past bookings (completed / done / cancelled) for a user ordered by newest first.
 * GET /api/bookings/past/:userId
 */
async function getPastBookings(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT
                b.id,
                b.booking_code,
                b.user_id,
                b.product_id,
                b.product_name,
                b.product_edition,
                b.product_image,
                b.store_id,
                b.store_name,
                b.store_distance,
                b.store_address,
                b.pickup_spot,
                b.advance_paid,
                b.balance_due,
                b.mrp,
                b.status,
                COALESCE(b.extended_count, 0)::int AS extended_count,
                b.expires_at,
                b.created_at,
                si.id AS inventory_id,
                si.stock_count,
                si.product_info_by_store
            FROM bookings b
            LEFT JOIN store_inventory si
                ON si.store_id = b.store_id AND si.product_id = b.product_id
            WHERE b.user_id = $1
              AND LOWER(b.status) IN ('completed', 'done', 'cancelled', 'expired')
            ORDER BY b.created_at DESC;
        `;

        const { rows } = await pool.query(query, [userId]);
        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getPastBookings:", error);
        return res.status(500).json({ error: "Failed to fetch past bookings" });
    }
}

module.exports = {
    getBookingSummary,
    getUserBookings,
    getPastBookings,
    extendBooking,
    createBooking,
};
