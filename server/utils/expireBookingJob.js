const pool = require("../config/db");
const { sendToUser, sendToStore, broadcastToUsers } = require("./socket.js");

/**
 * Finds active bookings that are past expires_at + 30 min grace period:
 * - Marks them as 'expired' and frees pickup_spot -> 'Front Counter'
 * - Restores +1 stock to store_inventory
 * - Notifies both the shopper and the store owner
 */
async function expireOverdueBookings() {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const expireQuery = `
            UPDATE bookings b
            SET status = 'expired',
                pickup_spot = 'Front Counter'
            FROM stores s
            WHERE b.store_id = s.id
              AND b.status IN ('shelf_check', 'confirmed', 'ready_for_pickup')
              AND b.expires_at < NOW() - INTERVAL '30 minutes'
            RETURNING
                b.id,
                b.user_id,
                b.store_id,
                b.product_id,
                b.booking_code,
                b.product_name,
                b.store_name,
                s.owner_id AS store_owner_id;
        `;

        const { rows } = await client.query(expireQuery);

        for (const booking of rows) {
            // 1. Return 1 held unit back to store_inventory
            if (booking.store_id && booking.product_id) {
                await client.query(
                    `UPDATE store_inventory
                     SET stock_count = stock_count + 1,
                         updated_at = NOW()
                     WHERE store_id = $1 AND product_id = $2`,
                    [booking.store_id, booking.product_id]
                );
            }

            // 2. Notify shopper
            if (booking.user_id) {
                await client.query(
                    `INSERT INTO notifications (user_id, title, message, type)
                     VALUES ($1, $2, $3, 'booking')`,
                    [
                        booking.user_id,
                        `Booking Expired (#${booking.booking_code})`,
                        `Your hold for ${booking.product_name} at ${booking.store_name} expired. Your refundable advance will be processed.`,
                    ]
                );
            }

            // 3. Notify store owner (if linked and different from shopper)
            if (
                booking.store_owner_id &&
                Number(booking.store_owner_id) !== Number(booking.user_id)
            ) {
                await client.query(
                    `INSERT INTO notifications (user_id, title, message, type)
                     VALUES ($1, $2, $3, 'booking')`,
                    [
                        booking.store_owner_id,
                        `Booking Expired (#${booking.booking_code})`,
                        `Hold expired for ${booking.product_name} at ${booking.store_name}. 1 unit has been returned to your stock.`,
                    ]
                );
            }
        }

        await client.query("COMMIT");

        if (rows.length > 0) {
            for (const booking of rows) {
                const wsEvent = {
                    type: "BOOKING_EXPIRED",
                    payload: {
                        bookingId: booking.id,
                        storeId: booking.store_id,
                        productId: booking.product_id,
                        bookingCode: booking.booking_code,
                    },
                };
                sendToUser(booking.user_id, wsEvent);
                sendToStore(booking.store_id, wsEvent);
                broadcastToUsers({
                    type: "STOCK_UPDATED",
                    payload: {
                        storeId: booking.store_id,
                        productId: booking.product_id,
                    },
                });
            }
            console.log(`Expired ${rows.length} overdue booking(s) and restored stock.`);
        }
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in expireOverdueBookings:", error);
    } finally {
        client.release();
    }
}

function startExpireBookingsJob() {
    // Run once on server startup
    expireOverdueBookings();

    // Run every 5 minutes
    setInterval(expireOverdueBookings, 5 * 60 * 1000);
}

module.exports = {
    expireOverdueBookings,
    startExpireBookingsJob,
};
