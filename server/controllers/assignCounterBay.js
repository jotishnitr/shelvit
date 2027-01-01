const pool = require("../config/db");
const { sendToUser, sendToStore } = require("../utils/socket.js");

// PATCH /api/partner/bookings/:bookingId/assign-bay
// Updates `bookings.pickup_spot` (e.g. "Counter Bay #03") and sets status to 'ready_for_pickup'.
const assignCounterBay = async (req, res) => {
    const ownerId = req.user.id;
    const bookingId = Number(req.params.bookingId);
    const pickupSpot = (req.body?.pickupSpot || "").trim();

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ message: "Invalid booking ID." });
    }
    if (!pickupSpot) {
        return res.status(400).json({ message: "Please provide a counter bay name." });
    }

    try {
        const { rows } = await pool.query(
            `UPDATE bookings b
             SET pickup_spot = $1,
                 status = 'ready_for_pickup'
             FROM stores s
             WHERE b.id = $2
               AND b.store_id = s.id
               AND s.owner_id = $3
             RETURNING b.id, b.user_id, b.store_id, b.booking_code, b.product_name, b.store_name, b.pickup_spot, b.status`,
            [pickupSpot, bookingId, ownerId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Booking not found for your store.",
            });
        }

        const booking = rows[0];

        // Notify the shopper that their item is ready at the assigned Counter Bay
        if (booking.user_id) {
            pool.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    booking.user_id,
                    `Ready for Pickup · #${booking.booking_code}`,
                    `Your ${booking.product_name} is verified and ready at ${booking.pickup_spot}, ${booking.store_name}. Show your QR pass or booking code at the counter.`,
                ]
            ).catch((err) => console.error("Notification error:", err.message));
        }

        const wsEvent = {
            type: "BOOKING_UPDATED",
            payload: {
                bookingId: booking.id,
                storeId: booking.store_id,
                bookingCode: booking.booking_code,
                pickupSpot: booking.pickup_spot,
                status: booking.status,
            },
        };
        sendToUser(booking.user_id, wsEvent);
        sendToStore(booking.store_id, wsEvent);

        return res.status(200).json({
            success: true,
            message: `Assigned to ${booking.pickup_spot} and marked Ready!`,
            booking,
        });
    } catch (error) {
        console.error("Error in assignCounterBay:", error);
        return res.status(500).json({
            message: "Failed to assign counter bay.",
        });
    }
};

module.exports = { assignCounterBay };
