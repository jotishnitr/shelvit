const pool = require("../config/db");
const { sendToUser, sendToStore, broadcastToUsers } = require("../utils/socket.js");

/**
 * DELETE /api/bookings/:bookingId
 * Cancels an active booking owned by the logged-in shopper:
 * - Sets booking status to 'cancelled' and clears counter_bay
 * - Restores +1 stock to store_inventory for that store & product
 * - Creates notifications for both shopper and store owner
 */
const deleteBooking = async (req, res) => {
    const userId = Number(req.user?.id);
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: "Valid bookingId is required" });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Find active booking belonging to this user
        const { rows } = await client.query(
            `SELECT b.*, s.owner_id AS store_owner_id
             FROM bookings b
             LEFT JOIN stores s ON s.id = b.store_id
             WHERE b.id = $1
               AND b.user_id = $2
               AND b.status IN ('shelf_check', 'confirmed', 'ready_for_pickup')
             FOR UPDATE OF b`,
            [bookingId, userId]
        );

        if (rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                error: "Active booking not found",
            });
        }

        const booking = rows[0];

        // 2. Mark booking as cancelled and free any assigned counter bay
        await client.query(
            `UPDATE bookings
             SET status = 'cancelled',
                 pickup_spot = 'Front Counter'
             WHERE id = $1 AND user_id = $2`,
            [bookingId, userId]
        );

        // 3. Return the held unit back to store_inventory
        if (booking.store_id && booking.product_id) {
            await client.query(
                `UPDATE store_inventory
                 SET stock_count = stock_count + 1,
                     updated_at = NOW()
                 WHERE store_id = $1 AND product_id = $2`,
                [booking.store_id, booking.product_id]
            );
        }

        // 4. Notify shopper
        await client.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES ($1, $2, $3, 'booking')`,
            [
                userId,
                `Booking Cancelled (#${booking.booking_code})`,
                `Your booking for ${booking.product_name} at ${booking.store_name} has been cancelled.`,
            ]
        );

        // 5. Notify store owner (if linked and different from shopper)
        if (booking.store_owner_id && Number(booking.store_owner_id) !== userId) {
            await client.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    booking.store_owner_id,
                    `Booking Cancelled by Customer (#${booking.booking_code})`,
                    `The customer cancelled their reservation for ${booking.product_name}. 1 unit has been returned to your stock.`,
                ]
            );
        }

        await client.query("COMMIT");

        const wsEvent = {
            type: "BOOKING_CANCELLED",
            payload: {
                bookingId,
                storeId: booking.store_id,
                productId: booking.product_id,
                bookingCode: booking.booking_code,
            },
        };
        sendToUser(userId, wsEvent);
        sendToStore(booking.store_id, wsEvent);
        broadcastToUsers({
            type: "STOCK_UPDATED",
            payload: {
                storeId: booking.store_id,
                productId: booking.product_id,
            },
        });

        return res.status(200).json({
            message: "Booking cancelled successfully",
            booking_id: bookingId,
            booking_code: booking.booking_code,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in deleteBooking:", error);
        return res.status(500).json({
            error: "Failed to cancel booking",
        });
    } finally {
        client.release();
    }
};

module.exports = { deleteBooking };
