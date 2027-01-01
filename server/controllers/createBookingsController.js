const pool = require("../config/db");
const { sendToUser, sendToStore, broadcastToUsers } = require('../utils/socket.js');
// Helper: creates booking notifications for both the shopper and the store owner
async function createBookingNotifications(
    client,
    { userId, ownerId, bookingCode, productName, storeName, advanceAmount }
) {
    // 1. Notification for the customer (shopper)
    await client.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, 'booking')`,
        [
            userId,
            `Booking Confirmed (#${bookingCode})`,
            `Your ${productName} booking is received at ${storeName}. The store is checking shelf stock and will notify you once it is ready for pickup.`,
        ]
    );

    // 2. Notification for the store owner (if the store is linked to a partner account)
    if (ownerId && ownerId !== userId) {
        const formattedAdvance = Number(advanceAmount || 0).toLocaleString("en-IN");
        await client.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES ($1, $2, $3, 'booking')`,
            [
                ownerId,
                `New Pickup Booking (#${bookingCode})`,
                `A customer reserved ${productName} (₹${formattedAdvance} advance paid). Please keep it ready at the pickup counter.`,
            ]
        );
    }
}

async function createBooking(req, res) {
    const userId = Number(req.user?.id || req.params.userId || req.body.user_id);
    const { inventory_id, store_id, product_id } = req.body || {};

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }
    if (!inventory_id && !(store_id && product_id)) {
        return res.status(400).json({
            error: "inventory_id (or store_id + product_id) is required",
        });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // 1. Atomically decrement stock for THAT store only
        const updateSql = inventory_id
            ? `UPDATE store_inventory
               SET stock_count = stock_count - 1, updated_at = NOW()
               WHERE id = $1 AND stock_count > 0
               RETURNING *;`
            : `UPDATE store_inventory
               SET stock_count = stock_count - 1, updated_at = NOW()
               WHERE store_id = $1 AND product_id = $2 AND stock_count > 0
               RETURNING *;`;

        const updateValues = inventory_id ? [inventory_id] : [store_id, product_id];
        const invResult = await client.query(updateSql, updateValues);

        if (invResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({ error: "Item is out of stock at this store" });
        }

        const inv = invResult.rows[0];

        // 2. Fetch product & store details (including store owner_id for notification)
        const detailsRes = await client.query(
            `SELECT
                p.name AS product_name, p.edition_specs AS product_edition, p.image_url AS product_image,
                s.name AS store_name, s.address AS store_address, s.area AS store_distance, s.owner_id AS store_owner_id
             FROM products p, stores s
             WHERE p.id = $1 AND s.id = $2`,
            [inv.product_id, inv.store_id]
        );
        const details = detailsRes.rows[0];

        // 3. Insert booking row
        const bookingCode = `ZLM-${Math.floor(1000 + Math.random() * 9000)}`;
        const insertRes = await client.query(
            `INSERT INTO bookings (
                booking_code, user_id, product_id, product_name, product_edition, product_image,
                store_id, store_name, store_distance, store_address,
                advance_paid, balance_due, mrp, status, expires_at
             ) VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10,
                $11, $12, $13, 'shelf_check', NOW() + INTERVAL '4 hours'
             )
             RETURNING *;`,
            [
                bookingCode,
                userId,
                inv.product_id,
                details.product_name,
                details.product_edition,
                details.product_image,
                inv.store_id,
                details.store_name,
                details.store_distance,
                details.store_address,
                inv.advance_amount,
                Number(inv.price) - Number(inv.advance_amount),
                inv.mrp,
            ]
        );

        // 4. Create notifications for both customer and store owner
        await createBookingNotifications(client, {
            userId,
            ownerId: details.store_owner_id,
            bookingCode,
            productName: details.product_name,
            storeName: details.store_name,
            advanceAmount: inv.advance_amount,
        });

        await client.query("COMMIT");

        // Send live WebSocket updates to the store, the booking user, and all shoppers
        sendToStore(inv.store_id, {
            type: "NEW_BOOKING",
            payload: {
                userId,
                storeId: inv.store_id,
                productId: inv.product_id,
                inventoryId: inv.id,
                bookingCode,
                productName: details.product_name,
                remainingStock: inv.stock_count,
            },
        });

        sendToUser(userId, {
            type: "BOOKING_CONFIRMED",
            payload: {
                storeId: inv.store_id,
                productId: inv.product_id,
                inventoryId: inv.id,
                bookingCode,
                status: "shelf_check",
            },
        });

        broadcastToUsers({
            type: "STOCK_UPDATED",
            payload: {
                storeId: inv.store_id,
                productId: inv.product_id,
                inventoryId: inv.id,
                remainingStock: inv.stock_count,
            },
        });

        return res.status(201).json({
            booking: insertRes.rows[0],
            remaining_stock: inv.stock_count,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in createBooking:", error);
        return res.status(500).json({ error: "Failed to create booking" });
    } finally {
        client.release();
    }
}

module.exports = { createBooking };
