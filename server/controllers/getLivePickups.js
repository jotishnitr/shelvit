const pool = require("../config/db");

/**
 * GET /api/partner/live-pickups
 * Optional query params:
 *   - ?storeId=<id>        Filter to a specific store owned by the partner
 *   - ?filter=<key>        "all" | "shelf_check" | "ready_for_pickup" | "expiring"
 *
 * Returns active pickup bookings for the logged-in store partner (req.user.id).
 * Always scoped by stores.owner_id so a partner can only view their own stores.
 */
const getLivePickups = async (req, res) => {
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

    const filter = (req.query.filter || "all").trim().toLowerCase();

    const conditions = [
        "s.owner_id = $1",
        "($2::int IS NULL OR s.id = $2)",
        "COALESCE(b.status, '') NOT IN ('cancelled', 'done', 'completed', 'picked_up')",
    ];

    if (filter === "shelf_check") {
        conditions.push("COALESCE(b.status, '') IN ('pending', 'shelf_check')");
    } else if (filter === "ready_for_pickup") {
        conditions.push("COALESCE(b.status, '') = 'ready_for_pickup'");
    } else if (filter === "expiring") {
        conditions.push(
            "b.expires_at IS NOT NULL AND b.expires_at <= NOW() + INTERVAL '60 minutes' AND b.expires_at > NOW()"
        );
    }

    const query = `
        SELECT
            b.id,
            b.booking_code,
            b.store_id,
            b.product_id,
            b.product_name,
            b.product_edition,
            b.product_image,
            b.pickup_spot,
            b.advance_paid,
            b.balance_due,
            b.mrp,
            b.status,
            b.expires_at,
            b.created_at,
            s.name AS store_name,
            u.name AS customer_name,
            p.model_number AS sku,
            CASE
                WHEN b.expires_at IS NULL THEN NULL
                ELSE GREATEST(0, EXTRACT(EPOCH FROM (b.expires_at - NOW()))::int)
            END AS remaining_seconds
        FROM bookings b
        INNER JOIN stores s ON s.id = b.store_id
        LEFT JOIN users u ON u.id = b.user_id
        LEFT JOIN products p ON p.id = b.product_id
        WHERE ${conditions.join(" AND ")}
        ORDER BY b.expires_at ASC NULLS LAST, b.created_at DESC;
    `;

    try {
        const { rows } = await pool.query(query, [ownerId, storeId]);

        const pickups = rows.map((row) => {
            const totalPrice =
                Number(row.advance_paid || 0) + Number(row.balance_due || 0);
            const remainingSeconds =
                row.remaining_seconds !== null
                    ? Number(row.remaining_seconds)
                    : null;

            return {
                id: row.id,
                bookingCode: row.booking_code || `ZLM-${row.id}`,
                storeId: row.store_id,
                storeName: row.store_name,
                customerName: row.customer_name || "Customer",
                productId: row.product_id,
                productName: row.product_name,
                productEdition: row.product_edition,
                productImage: row.product_image,
                sku: row.sku || "N/A",
                pickupSpot: row.pickup_spot || "Front Counter",
                advancePaid: Number(row.advance_paid || 0),
                balanceDue: Number(row.balance_due || 0),
                price: totalPrice > 0 ? totalPrice : Number(row.mrp || 0),
                mrp: Number(row.mrp || 0),
                status: row.status || "ready_for_pickup",
                expiresAt: row.expires_at,
                createdAt: row.created_at,
                remainingSeconds,
                expiringSoon:
                    remainingSeconds !== null &&
                    remainingSeconds > 0 &&
                    remainingSeconds <= 3600,
            };
        });

        return res.status(200).json({
            success: true,
            count: pickups.length,
            pickups,
        });
    } catch (error) {
        console.error("Error in getLivePickups:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch live pickup queue",
        });
    }
};

module.exports = { getLivePickups };
