const pool = require("../config/db");
const { sendToUser, sendToStore, broadcastToUsers } = require("../utils/socket.js");

/**
 * POST /api/booking-requests
 * Shopper submits a hold request before stock is deducted or a booking is finalized.
 */
const postBookingRequest = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const productId = Number(req.body?.product_id);
        const storeId = Number(req.body?.store_id);
        const storeInventoryId = Number(
            req.body?.store_inventory_id ?? req.body?.inventory_id
        );

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ message: "Please sign in first." });
        }

        if (
            !Number.isInteger(productId) || productId <= 0 ||
            !Number.isInteger(storeId) || storeId <= 0 ||
            !Number.isInteger(storeInventoryId) || storeInventoryId <= 0
        ) {
            return res.status(400).json({
                message: "product_id, store_id, and store_inventory_id are required.",
            });
        }

        // Verify the inventory row exists and belongs to this store & product
        const checkRes = await pool.query(
            `SELECT si.id, si.stock_count, p.name AS product_name, s.name AS store_name, s.owner_id
             FROM store_inventory si
             INNER JOIN products p ON p.id = si.product_id
             INNER JOIN stores s ON s.id = si.store_id
             WHERE si.id = $1 AND si.store_id = $2 AND si.product_id = $3
             LIMIT 1`,
            [storeInventoryId, storeId, productId]
        );

        if (checkRes.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found in this store's inventory.",
            });
        }

        const item = checkRes.rows[0];
        if (Number(item.stock_count) <= 0) {
            return res.status(409).json({
                message: "This item is currently out of stock at this store.",
            });
        }

        const insertQuery = `
            INSERT INTO booking_requests (user_id, product_id, store_id, store_inventory_id)
            VALUES ($1, $2, $3, $4)
            RETURNING id, user_id, product_id, store_id, store_inventory_id, status, expires_at, created_at;
        `;

        const { rows } = await pool.query(insertQuery, [
            userId,
            productId,
            storeId,
            storeInventoryId,
        ]);
        const bookingRequest = rows[0];

        // Notify the store owner (if linked)
        if (item.owner_id && Number(item.owner_id) !== userId) {
            pool.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    item.owner_id,
                    `New Booking Request`,
                    `A customer requested to hold ${item.product_name} at ${item.store_name}. Please check shelf stock and accept or reject.`,
                ]
            ).catch((err) => console.error("Request notification error:", err.message));
        }

        sendToStore(bookingRequest.store_id, {
            type: "BOOKING_PENDING_REQUEST",
            payload: {
                requestId: bookingRequest.id,
                storeId: bookingRequest.store_id,
                productId: bookingRequest.product_id,
                status: bookingRequest.status,
            },
        });

        return res.status(201).json({
            message: "Booking request submitted. Waiting for store confirmation.",
            request: bookingRequest,
        });
    } catch (err) {
        console.error("Error in postBookingRequest:", err);
        return res.status(500).json({
            message: "Failed to submit booking request.",
        });
    }
};

/**
 * GET /api/partner/requests?storeId=...
 * Fetches pending booking requests for a store owned by the logged-in partner.
 */
const getPartnerBookingRequests = async (req, res) => {
    try {
        const ownerId = Number(req.user?.id);
        const storeId = Number(req.query?.storeId || req.params?.storeId);

        if (!Number.isInteger(ownerId) || ownerId <= 0) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const query = Number.isInteger(storeId) && storeId > 0
            ? `SELECT
                    br.id,
                    br.user_id,
                    br.product_id,
                    br.store_id,
                    br.store_inventory_id,
                    br.status,
                    br.created_at,
                    br.expires_at,
                    u.name AS customer_name,
                    p.name AS product_name,
                    p.image_url AS product_image,
                    p.edition_specs AS product_edition,
                    s.name AS store_name,
                    si.price,
                    si.advance_amount,
                    si.stock_count
               FROM booking_requests br
               INNER JOIN stores s ON s.id = br.store_id
               LEFT JOIN users u ON u.id = br.user_id
               LEFT JOIN products p ON p.id = br.product_id
               LEFT JOIN store_inventory si ON si.id = br.store_inventory_id
               WHERE s.owner_id = $1
                 AND br.store_id = $2
                 AND br.status = 'pending'
               ORDER BY br.created_at DESC;`
            : `SELECT
                    br.id,
                    br.user_id,
                    br.product_id,
                    br.store_id,
                    br.store_inventory_id,
                    br.status,
                    br.created_at,
                    br.expires_at,
                    u.name AS customer_name,
                    p.name AS product_name,
                    p.image_url AS product_image,
                    p.edition_specs AS product_edition,
                    s.name AS store_name,
                    si.price,
                    si.advance_amount,
                    si.stock_count
               FROM booking_requests br
               INNER JOIN stores s ON s.id = br.store_id
               LEFT JOIN users u ON u.id = br.user_id
               LEFT JOIN products p ON p.id = br.product_id
               LEFT JOIN store_inventory si ON si.id = br.store_inventory_id
               WHERE s.owner_id = $1
                 AND br.status = 'pending'
               ORDER BY br.created_at DESC;`;

        const params =
            Number.isInteger(storeId) && storeId > 0
                ? [ownerId, storeId]
                : [ownerId];

        const { rows } = await pool.query(query, params);

        return res.status(200).json({
            count: rows.length,
            bookingRequests: rows,
        });
    } catch (err) {
        console.error("Error in getPartnerBookingRequests:", err);
        return res.status(500).json({
            message: "Failed to fetch booking requests.",
        });
    }
};

/**
 * PATCH /api/partner/requests/:id/respond
 * Store partner accepts or rejects a pending booking request.
 * - accept: checks stock > 0, decrements stock (-1), creates booking row, notifies shopper & emits WS events.
 * - reject: marks request 'rejected' (works even if stock === 0), notifies shopper & emits WS events.
 */
const updateBookingRequest = async (req, res) => {
    const ownerId = Number(req.user?.id);
    const requestId = Number(req.params?.id || req.body?.booking_request_id);
    const action = typeof req.body?.action === "string"
        ? req.body.action.trim().toLowerCase()
        : "";
    const reason = typeof req.body?.reason === "string"
        ? req.body.reason.trim()
        : null;

    if (!Number.isInteger(ownerId) || ownerId <= 0) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    if (!Number.isInteger(requestId) || requestId <= 0) {
        return res.status(400).json({ message: "Valid booking_request_id is required." });
    }
    if (action !== "accept" && action !== "reject") {
        return res.status(400).json({
            message: "action must be either 'accept' or 'reject'.",
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Lock the pending request and verify store ownership
        const reqRes = await client.query(
            `SELECT
                br.id,
                br.user_id,
                br.product_id,
                br.store_id,
                br.store_inventory_id,
                br.status,
                p.name AS product_name,
                p.edition_specs AS product_edition,
                p.image_url AS product_image,
                s.name AS store_name,
                s.address AS store_address,
                s.area AS store_distance
             FROM booking_requests br
             INNER JOIN stores s ON s.id = br.store_id
             LEFT JOIN products p ON p.id = br.product_id
             WHERE br.id = $1
               AND s.owner_id = $2
               AND br.status = 'pending'
             FOR UPDATE OF br`,
            [requestId, ownerId]
        );

        if (reqRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Pending booking request not found for your store.",
            });
        }

        const bookingReq = reqRes.rows[0];

        if (action === "accept") {
            // 2. Atomically decrement stock (only succeeds if stock_count > 0)
            const invRes = await client.query(
                `UPDATE store_inventory
                 SET stock_count = stock_count - 1,
                     updated_at = NOW()
                 WHERE id = $1 AND stock_count > 0
                 RETURNING id, price, mrp, advance_amount, stock_count`,
                [bookingReq.store_inventory_id]
            );

            if (invRes.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    message: "Cannot accept: item is out of stock.",
                });
            }

            const inv = invRes.rows[0];

            // 3. Create the actual booking row
            const bookingCode = `ZLM-${Math.floor(1000 + Math.random() * 9000)}`;
            const bookingInsertRes = await client.query(
                `INSERT INTO bookings (
                    booking_code, user_id, product_id, product_name, product_edition, product_image,
                    store_id, store_name, store_distance, store_address,
                    advance_paid, balance_due, mrp, status, expires_at
                 ) VALUES (
                    $1, $2, $3, $4, $5, $6,
                    $7, $8, $9, $10,
                    $11, $12, $13, 'shelf_check', NOW() + INTERVAL '4 hours'
                 )
                 RETURNING *`,
                [
                    bookingCode,
                    bookingReq.user_id,
                    bookingReq.product_id,
                    bookingReq.product_name,
                    bookingReq.product_edition,
                    bookingReq.product_image,
                    bookingReq.store_id,
                    bookingReq.store_name,
                    bookingReq.store_distance,
                    bookingReq.store_address,
                    inv.advance_amount,
                    Number(inv.price) - Number(inv.advance_amount),
                    inv.mrp,
                ]
            );

            const createdBooking = bookingInsertRes.rows[0];

            // 4. Mark request as accepted
            const updateReqRes = await client.query(
                `UPDATE booking_requests
                 SET status = 'accepted'
                 WHERE id = $1
                 RETURNING id, user_id, store_id, product_id, store_inventory_id, status`,
                [requestId]
            );
            const updatedRequest = updateReqRes.rows[0];

            // 5. Notify shopper
            await client.query(
                `INSERT INTO notifications (user_id, title, message, type)
                 VALUES ($1, $2, $3, 'booking')`,
                [
                    bookingReq.user_id,
                    `Booking Request Accepted (#${bookingCode})`,
                    `Your request for ${bookingReq.product_name} at ${bookingReq.store_name} was accepted!`,
                ]
            );

            await client.query("COMMIT");

            const stockEvent = {
                type: "STOCK_UPDATED",
                payload: {
                    storeId: updatedRequest.store_id,
                    productId: updatedRequest.product_id,
                    inventoryId: updatedRequest.store_inventory_id,
                    remainingStock: inv.stock_count,
                },
            };
            const acceptedEvent = {
                type: "REQUEST_ACCEPTED",
                payload: {
                    storeId: updatedRequest.store_id,
                    booking_request_id: updatedRequest.id,
                    bookingId: createdBooking.id,
                    bookingCode,
                    status: updatedRequest.status,
                },
            };

            sendToStore(updatedRequest.store_id, stockEvent);
            sendToStore(updatedRequest.store_id, acceptedEvent);
            sendToUser(updatedRequest.user_id, acceptedEvent);
            broadcastToUsers(stockEvent);

            return res.status(200).json({
                message: `Booking request accepted! Created booking #${bookingCode}.`,
                bookingRequest: updatedRequest,
                booking: createdBooking,
                remaining_stock: inv.stock_count,
            });
        }

        // action === "reject" (allowed even when stock_count is 0)
        const rejectRes = await client.query(
            `UPDATE booking_requests
             SET status = 'rejected'
             WHERE id = $1
             RETURNING id, user_id, store_id, product_id, store_inventory_id, status`,
            [requestId]
        );
        const updatedRequest = rejectRes.rows[0];

        const rejectMsg = reason
            ? `Your request for ${bookingReq.product_name} at ${bookingReq.store_name} was rejected (${reason}).`
            : `Your request for ${bookingReq.product_name} at ${bookingReq.store_name} was rejected by the storekeeper.`;

        await client.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES ($1, $2, $3, 'booking')`,
            [
                bookingReq.user_id,
                `Booking Request Rejected`,
                rejectMsg,
            ]
        );

        await client.query("COMMIT");

        const rejectedEvent = {
            type: "REQUEST_REJECTED",
            payload: {
                storeId: updatedRequest.store_id,
                booking_request_id: updatedRequest.id,
                status: updatedRequest.status,
            },
        };
        sendToStore(updatedRequest.store_id, rejectedEvent);
        sendToUser(updatedRequest.user_id, rejectedEvent);

        return res.status(200).json({
            message: "Booking request rejected.",
            bookingRequest: updatedRequest,
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Error in updateBookingRequest:", err);
        return res.status(500).json({
            message: "Failed to update booking request.",
        });
    } finally {
        client.release();
    }
};

module.exports = {
    postBookingRequest,
    getPartnerBookingRequests,
    updateBookingRequest,
};
