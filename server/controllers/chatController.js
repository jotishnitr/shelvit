const pool = require("../config/db");
const { sendToUser, sendToStore } = require("../utils/socket.js");

/**
 * Helper: load a booking with its store owner so we can authorize chat access.
 */
async function findAuthorizedBooking(bookingId, userId) {
    const { rows } = await pool.query(
        `SELECT
            b.id,
            b.booking_code,
            b.user_id,
            b.store_id,
            b.product_name,
            b.store_name,
            s.owner_id AS store_owner_id
         FROM bookings b
         LEFT JOIN stores s ON s.id = b.store_id
         WHERE b.id = $1
         LIMIT 1`,
        [bookingId]
    );

    if (rows.length === 0) {
        return { error: "Booking not found", status: 404 };
    }

    const booking = rows[0];
    const isShopper = Number(booking.user_id) === Number(userId);
    const isStoreOwner =
        booking.store_owner_id && Number(booking.store_owner_id) === Number(userId);

    if (!isShopper && !isStoreOwner) {
        return { error: "Not authorized to access this chat", status: 403 };
    }

    return {
        booking,
        senderRole: isStoreOwner && !isShopper ? "store" : "user",
    };
}

/**
 * GET /api/chat/:bookingId
 * Returns all messages for a booking ordered oldest -> newest.
 */
const getChatMessages = async (req, res) => {
    const userId = Number(req.user?.id);
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: "Valid bookingId is required" });
    }

    try {
        const authCheck = await findAuthorizedBooking(bookingId, userId);
        if (authCheck.error) {
            return res.status(authCheck.status).json({ error: authCheck.error });
        }

        const { rows } = await pool.query(
            `SELECT
                id,
                booking_id,
                sender_id,
                sender_role,
                sender_name,
                text,
                created_at
             FROM messages
             WHERE booking_id = $1
             ORDER BY created_at ASC`,
            [bookingId]
        );

        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getChatMessages:", error);
        return res.status(500).json({ error: "Failed to load chat messages" });
    }
};

/**
 * POST /api/chat/:bookingId
 * Saves a new chat message and pushes it live over WebSocket to shopper & store.
 */
const postChatMessage = async (req, res) => {
    const userId = Number(req.user?.id);
    const bookingId = Number(req.params.bookingId);
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const requestedRole = req.body?.sender_role;

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: "Valid bookingId is required" });
    }
    if (!text) {
        return res.status(400).json({ error: "Message text cannot be empty" });
    }
    if (text.length > 1000) {
        return res.status(400).json({ error: "Message is too long (max 1000 characters)" });
    }

    try {
        const authCheck = await findAuthorizedBooking(bookingId, userId);
        if (authCheck.error) {
            return res.status(authCheck.status).json({ error: authCheck.error });
        }

        const { booking } = authCheck;
        const isStoreOwner =
            booking.store_owner_id && Number(booking.store_owner_id) === Number(userId);
        const isShopper = Number(booking.user_id) === Number(userId);

        // Allow partner testing their own booking to send as the role of the portal they are in
        let senderRole = authCheck.senderRole;
        if (isStoreOwner && isShopper && (requestedRole === "store" || requestedRole === "user")) {
            senderRole = requestedRole;
        }

        const senderName =
            senderRole === "store"
                ? booking.store_name || req.user?.name || "Store"
                : req.user?.name || "Customer";

        const { rows } = await pool.query(
            `INSERT INTO messages (booking_id, sender_id, sender_role, sender_name, text)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, booking_id, sender_id, sender_role, sender_name, text, created_at`,
            [bookingId, userId, senderRole, senderName, text]
        );

        const savedMessage = rows[0];

        const event = {
            type: "CHAT_MESSAGE",
            payload: savedMessage,
        };

        sendToUser(booking.user_id, event);
        sendToStore(booking.store_id, event);

        return res.status(201).json(savedMessage);
    } catch (error) {
        console.error("Error in postChatMessage:", error);
        return res.status(500).json({ error: "Failed to send message" });
    }
};

module.exports = {
    getChatMessages,
    postChatMessage,
};
