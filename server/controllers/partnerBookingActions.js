const pool = require("../config/db");
const { sendToUser, sendToStore, broadcastToUsers } = require("../utils/socket.js");

// Shared helper: inserts notifications for both the shopper and the storekeeper
async function notifyBoth(executor, { shopperId, ownerId, shopperTitle, shopperMsg, ownerTitle, ownerMsg }) {
    if (shopperId) {
        await executor.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES ($1, $2, $3, 'booking')`,
            [shopperId, shopperTitle, shopperMsg]
        );
    }

    if (ownerId && ownerId !== shopperId) {
        await executor.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES ($1, $2, $3, 'booking')`,
            [ownerId, ownerTitle, ownerMsg]
        );
    }
}

// PATCH /api/partner/bookings/:bookingId/extend
// Adds +2 hours to a booking's expiry time and notifies both shopper & storekeeper.
const extendPartnerBooking = async (req, res) => {
    const ownerId = req.user.id;
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ message: "Invalid booking ID." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const { rows } = await client.query(
            `UPDATE bookings b
             SET expires_at = GREATEST(COALESCE(b.expires_at, NOW()), NOW()) + INTERVAL '2 hours',
                 extended_count = COALESCE(b.extended_count, 0) + 1
             FROM stores s
             WHERE b.id = $1
               AND b.store_id = s.id
               AND s.owner_id = $2
               AND COALESCE(b.status, '') NOT IN ('cancelled', 'completed', 'picked_up', 'done', 'expired')
             RETURNING b.id, b.user_id, b.store_id, b.booking_code, b.product_name, b.store_name, b.expires_at, b.extended_count`,
            [bookingId, ownerId]
        );

        if (rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Active booking not found for your store.",
            });
        }

        const booking = rows[0];

        await notifyBoth(client, {
            shopperId: booking.user_id,
            ownerId,
            shopperTitle: `Pickup Extended (+2h) · #${booking.booking_code}`,
            shopperMsg: `${booking.store_name} extended your hold on ${booking.product_name} by 2 more hours.`,
            ownerTitle: `Booking Extended (+2h) · #${booking.booking_code}`,
            ownerMsg: `You extended pickup time for ${booking.product_name} at ${booking.store_name} by 2 hours.`,
        });

        await client.query("COMMIT");

        const wsEvent = {
            type: "BOOKING_UPDATED",
            payload: { bookingId: booking.id, storeId: booking.store_id, bookingCode: booking.booking_code },
        };
        sendToUser(booking.user_id, wsEvent);
        sendToStore(booking.store_id, wsEvent);

        return res.status(200).json({
            success: true,
            message: `Booking #${booking.booking_code} extended by 2 hours.`,
            booking,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in extendPartnerBooking:", error);
        return res.status(500).json({
            message: "Failed to extend booking.",
        });
    } finally {
        client.release();
    }
};

// PATCH /api/partner/bookings/:bookingId/release
// Cancels the booking, frees the Counter Bay, restores +1 stock, and notifies both shopper & storekeeper.
const releasePartnerBooking = async (req, res) => {
    const ownerId = req.user.id;
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ message: "Invalid booking ID." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const cancelRes = await client.query(
            `UPDATE bookings b
             SET status = 'cancelled',
                 pickup_spot = 'Front Counter'
             FROM stores s
             WHERE b.id = $1
               AND b.store_id = s.id
               AND s.owner_id = $2
               AND COALESCE(b.status, '') NOT IN ('cancelled', 'completed', 'picked_up', 'done', 'expired')
             RETURNING b.id, b.user_id, b.store_id, b.product_id, b.booking_code, b.product_name, b.store_name`,
            [bookingId, ownerId]
        );

        if (cancelRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Active booking not found for your store.",
            });
        }

        const booking = cancelRes.rows[0];

        // Restore +1 back to that store's stock count
        await client.query(
            `UPDATE store_inventory
             SET stock_count = stock_count + 1,
                 updated_at = NOW()
             WHERE store_id = $1 AND product_id = $2`,
            [booking.store_id, booking.product_id]
        );

        await notifyBoth(client, {
            shopperId: booking.user_id,
            ownerId,
            shopperTitle: `Booking Released · #${booking.booking_code}`,
            shopperMsg: `Your booking for ${booking.product_name} at ${booking.store_name} was cancelled/released. Your refundable advance will be processed.`,
            ownerTitle: `Booking Released · #${booking.booking_code}`,
            ownerMsg: `Hold released for ${booking.product_name} at ${booking.store_name}. 1 unit was added back to your stock.`,
        });

        await client.query("COMMIT");

        const wsEvent = {
            type: "BOOKING_CANCELLED",
            payload: { bookingId: booking.id, storeId: booking.store_id, productId: booking.product_id },
        };
        sendToUser(booking.user_id, wsEvent);
        sendToStore(booking.store_id, wsEvent);
        broadcastToUsers({
            type: "STOCK_UPDATED",
            payload: { storeId: booking.store_id, productId: booking.product_id },
        });

        return res.status(200).json({
            success: true,
            message: `Booking #${booking.booking_code} released and stock restored (+1).`,
            booking,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in releasePartnerBooking:", error);
        return res.status(500).json({
            message: "Failed to release booking.",
        });
    } finally {
        client.release();
    }
};

module.exports = { extendPartnerBooking, releasePartnerBooking };
