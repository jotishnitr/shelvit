const pool = require("../config/db");

// GET /api/partner/bookings
// Optional query param: ?q=<booking_code | customer | product | model>
// Returns all bookings (active, completed, expired, cancelled) for the partner's store(s).
const getPartnerBookings = async (req, res) => {
    const ownerId = req.user.id;
    const rawStoreId = req.query.storeId;
    const storeId =
        rawStoreId !== undefined && rawStoreId !== "" ? Number(rawStoreId) : null;
    if (storeId !== null && (!Number.isInteger(storeId) || storeId <= 0)) {
        return res.status(400).json({ message: "Invalid storeId." });
    }

    const search = (req.query.q || "").trim();

    const conditions = ["s.owner_id = $1", "($2::int IS NULL OR s.id = $2)"];
    const values = [ownerId, storeId];

    if (search) {
        values.push(`%${search}%`);
        const idx = values.length;
        conditions.push(`(
            COALESCE(b.booking_code, '') ILIKE $${idx}
            OR COALESCE(b.product_name, '') ILIKE $${idx}
            OR COALESCE(u.name, '') ILIKE $${idx}
            OR COALESCE(p.model_number, '') ILIKE $${idx}
        )`);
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
        ORDER BY b.created_at DESC, b.id DESC;
    `;

    try {
        const { rows } = await pool.query(query, values);

        const bookings = rows.map((row) => {
            const totalPrice =
                Number(row.advance_paid || 0) + Number(row.balance_due || 0);
            const remainingSeconds =
                row.remaining_seconds !== null
                    ? Number(row.remaining_seconds)
                    : null;
            const status = (row.status || "ready_for_pickup").toLowerCase();
            const isCompleted =
                status === "done" ||
                status === "completed" ||
                status === "picked_up";
            const isCancelled = status === "cancelled";
            const isExpired =
                status === "expired" ||
                (!isCompleted &&
                    !isCancelled &&
                    remainingSeconds !== null &&
                    remainingSeconds <= 0);

            return {
                id: row.id,
                bookingCode: row.booking_code || `ZLM-${row.id}`,
                storeId: row.store_id,
                storeName: row.store_name,
                customerName: row.customer_name || "Customer",
                productName: row.product_name,
                productEdition: row.product_edition || "",
                sku: row.sku || "N/A",
                pickupSpot: row.pickup_spot || "Front Counter",
                advancePaid: Number(row.advance_paid || 0),
                balanceDue: Number(row.balance_due || 0),
                price: totalPrice > 0 ? totalPrice : Number(row.mrp || 0),
                status,
                isCompleted,
                isCancelled,
                isExpired,
                isActive: !isCompleted && !isCancelled && !isExpired,
                remainingSeconds,
                expiringSoon:
                    !isCompleted &&
                    !isCancelled &&
                    remainingSeconds !== null &&
                    remainingSeconds > 0 &&
                    remainingSeconds <= 3600,
                createdAt: row.created_at,
                expiresAt: row.expires_at,
            };
        });

        return res.status(200).json({
            count: bookings.length,
            bookings,
        });
    } catch (error) {
        console.error("Error in getPartnerBookings:", error);
        return res.status(500).json({
            message: "Failed to fetch store bookings",
        });
    }
};

module.exports = { getPartnerBookings };
