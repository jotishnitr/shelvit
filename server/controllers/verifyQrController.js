const pool = require("../config/db");
const { sendToUser, sendToStore } = require("../utils/socket.js");

// POST /api/partner/bookings/verify-qr
// Verifies a scanned QR code (or manually entered booking code) against the partner's store.
const verifyBookingQr = async (req, res) => {
    const ownerId = req.user.id;
    const rawCode = String(req.body?.bookingCode || "")
        .replace(/^BOOKING\s*#/i, "")
        .replace(/^#/, "")
        .trim();

    if (!rawCode) {
        return res.status(400).json({
            verified: false,
            message: "Booking code is empty.",
        });
    }

    try {
        const { rows } = await pool.query(
            `SELECT
                b.id,
                b.booking_code,
                b.user_id,
                b.store_id,
                b.product_name,
                b.product_edition,
                b.pickup_spot,
                b.advance_paid,
                b.balance_due,
                b.mrp,
                b.status,
                s.name AS store_name,
                u.name AS customer_name
             FROM bookings b
             INNER JOIN stores s ON s.id = b.store_id
             LEFT JOIN users u ON u.id = b.user_id
             WHERE LOWER(b.booking_code) = LOWER($1)
               AND s.owner_id = $2
             LIMIT 1`,
            [rawCode, ownerId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                verified: false,
                message: `No booking found matching "${rawCode}" in your store.`,
            });
        }

        const booking = rows[0];
        const status = (booking.status || "").toLowerCase();

        if (status === "done" || status === "completed" || status === "picked_up") {
            return res.status(409).json({
                verified: false,
                message: `Booking #${booking.booking_code} is already marked as done.`,
            });
        }

        if (status === "cancelled") {
            return res.status(409).json({
                verified: false,
                message: `Booking #${booking.booking_code} was cancelled / released.`,
            });
        }

        return res.status(200).json({
            verified: true,
            message: `Booking #${booking.booking_code} verified! Please confirm to complete pickup.`,
            booking: {
                id: booking.id,
                bookingCode: booking.booking_code,
                customerName: booking.customer_name || "Customer",
                productName: booking.product_name,
                productEdition: booking.product_edition || "",
                storeName: booking.store_name,
                pickupSpot: booking.pickup_spot || "Front Counter",
                advancePaid: Number(booking.advance_paid || 0),
                balanceDue: Number(booking.balance_due || 0),
                status: booking.status,
            },
        });
    } catch (error) {
        console.error("Error in verifyBookingQr:", error);
        return res.status(500).json({
            verified: false,
            message: "Failed to verify booking code.",
        });
    }
};

// PATCH /api/partner/bookings/:bookingId/complete
// Storekeeper accepts the verified QR code -> sets status = 'done', frees bay, notifies both.
const completeBooking = async (req, res) => {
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
             SET status = 'done',
                 pickup_spot = 'Front Counter'
             FROM stores s
             WHERE b.id = $1
               AND b.store_id = s.id
               AND s.owner_id = $2
               AND COALESCE(b.status, '') NOT IN ('done', 'completed', 'picked_up', 'cancelled', 'expired')
             RETURNING b.id, b.user_id, b.store_id, b.booking_code, b.product_name, b.store_name, b.advance_paid, b.balance_due`,
            [bookingId, ownerId]
        );

        if (rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Active booking not found for your store.",
            });
        }

        const booking = rows[0];

        // Notify shopper
        if (booking.user_id) {
            await client.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    booking.user_id,
                    `Pickup Complete · #${booking.booking_code}`,
                    `Thank you for picking up ${booking.product_name} from ${booking.store_name}!`,
                ]
            );
        }

        // Notify storekeeper (avoid duplicate if same test account)
        if (ownerId && ownerId !== booking.user_id) {
            await client.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    ownerId,
                    `Handover Done · #${booking.booking_code}`,
                    `You completed pickup for ${booking.product_name} at ${booking.store_name}.`,
                ]
            );
        }

        await client.query("COMMIT");

        const wsEvent = {
            type: "BOOKING_COMPLETED",
            payload: {
                bookingId: booking.id,
                storeId: booking.store_id,
                bookingCode: booking.booking_code,
            },
        };
        sendToUser(booking.user_id, wsEvent);
        sendToStore(booking.store_id, wsEvent);

        return res.status(200).json({
            success: true,
            message: `Booking #${booking.booking_code} marked as done!`,
            booking,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in completeBooking:", error);
        return res.status(500).json({
            message: "Failed to complete booking.",
        });
    } finally {
        client.release();
    }
};

module.exports = { verifyBookingQr, completeBooking };
