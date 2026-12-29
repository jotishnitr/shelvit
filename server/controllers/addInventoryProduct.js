const pool = require("../config/db");

// POST /api/partner/inventory/add
// Adds a product to the partner's store_inventory.
// - If the product does not exist in `products`, inserts it there first.
// - If the product is already in `store_inventory` for this store, adds to stock_count.
const addInventoryProduct = async (req, res) => {
    const ownerId = req.user.id;
    const {
        storeId,
        name,
        brand,
        model_number,
        category,
        edition_specs,
        image_url,
        price,
        mrp,
        advance_amount,
        stock_count,
        product_info_by_store,
    } = req.body || {};

    const cleanName = (name || "").trim();
    const cleanBrand = (brand || "").trim() || null;
    const cleanModel = (model_number || "").trim() || null;
    const cleanCategory = (category || "").trim() || null;
    const cleanSpecs = (edition_specs || "").trim() || null;
    const cleanImage = (image_url || "").trim() || null;
    const cleanStoreLink = (product_info_by_store || "").trim() || null;

    const numPrice = Number(price);
    const numMrp = mrp !== "" && mrp != null ? Number(mrp) : null;
    const numAdvance =
        advance_amount !== "" && advance_amount != null
            ? Number(advance_amount)
            : 250;
    const numStock = Number(stock_count);

    if (!cleanName) {
        return res.status(400).json({ message: "Product name is required." });
    }
    if (Number.isNaN(numPrice) || numPrice <= 0) {
        return res
            .status(400)
            .json({ message: "Please enter a valid selling price." });
    }
    if (!Number.isInteger(numStock) || numStock < 0) {
        return res
            .status(400)
            .json({ message: "Please enter a valid stock quantity (0 or more)." });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Find the logged-in partner's store
        const storeQuery = storeId
            ? `SELECT id, name, city FROM stores WHERE id = $1 AND owner_id = $2`
            : `SELECT id, name, city FROM stores WHERE owner_id = $1 ORDER BY id ASC LIMIT 1`;
        const storeParams = storeId ? [Number(storeId), ownerId] : [ownerId];
        const storeRes = await client.query(storeQuery, storeParams);

        if (storeRes.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "No store linked to your partner account.",
            });
        }

        const targetStoreId = storeRes.rows[0].id;
        const targetStoreName = storeRes.rows[0].name;
        const targetStoreCity = storeRes.rows[0].city || "Vijayawada";

        // 2. Check if the product already exists in `products`
        let productRes;
        if (cleanModel) {
            productRes = await client.query(
                `SELECT id, image_url FROM products
                 WHERE LOWER(model_number) = LOWER($1)
                 LIMIT 1`,
                [cleanModel]
            );
        } else {
            productRes = await client.query(
                `SELECT id, image_url FROM products
                 WHERE LOWER(name) = LOWER($1)
                 LIMIT 1`,
                [cleanName]
            );
        }

        let productId;
        let productCreated = false;

        if (productRes.rows.length > 0) {
            productId = productRes.rows[0].id;
            // Save photo if the existing product didn't have one
            if (!productRes.rows[0].image_url && cleanImage) {
                await client.query(
                    `UPDATE products SET image_url = $1 WHERE id = $2`,
                    [cleanImage, productId]
                );
            }
        } else {
            const insertProd = await client.query(
                `INSERT INTO products (name, brand, model_number, category, edition_specs, image_url)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING id`,
                [
                    cleanName,
                    cleanBrand,
                    cleanModel,
                    cleanCategory,
                    cleanSpecs,
                    cleanImage,
                ]
            );
            productId = insertProd.rows[0].id;
            productCreated = true;
        }

        // 3. Check if this product is already in the store's `store_inventory`
        const existingInv = await client.query(
            `SELECT id, price, stock_count FROM store_inventory
             WHERE store_id = $1 AND product_id = $2
             LIMIT 1`,
            [targetStoreId, productId]
        );

        let inventoryItem;
        let action;
        let oldPrice = null;
        let oldStock = 0;

        if (existingInv.rows.length > 0) {
            oldPrice = Number(existingInv.rows[0].price);
            oldStock = Number(existingInv.rows[0].stock_count);

            // Already in inventory -> add to existing stock_count & update details
            const updateRes = await client.query(
                `UPDATE store_inventory
                 SET stock_count = stock_count + $1,
                     price = $2,
                     mrp = COALESCE($3, mrp),
                     advance_amount = $4,
                     product_info_by_store = COALESCE($5, product_info_by_store),
                     updated_at = NOW()
                 WHERE id = $6
                 RETURNING id, store_id, product_id, price, mrp, advance_amount, stock_count, product_info_by_store`,
                [
                    numStock,
                    numPrice,
                    numMrp,
                    numAdvance,
                    cleanStoreLink,
                    existingInv.rows[0].id,
                ]
            );
            inventoryItem = updateRes.rows[0];
            action = "updated";
        } else {
            // New to this store -> insert into store_inventory
            const insertRes = await client.query(
                `INSERT INTO store_inventory
                 (store_id, product_id, price, mrp, advance_amount, stock_count, product_info_by_store)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING id, store_id, product_id, price, mrp, advance_amount, stock_count, product_info_by_store`,
                [
                    targetStoreId,
                    productId,
                    numPrice,
                    numMrp,
                    numAdvance,
                    numStock,
                    cleanStoreLink,
                ]
            );
            inventoryItem = insertRes.rows[0];
            action = "created";
        }

        // 4. Add alert row into `radar` table when stock is added or price is updated
        const priceChanged = oldPrice !== null && numPrice !== oldPrice;
        const priceDropped = oldPrice !== null && numPrice < oldPrice;
        const stockAdded = numStock > 0;

        if (action === "created" || priceChanged || stockAdded) {
            let badgeText = "Restocked!";
            let badgeType = "teal";
            let detailsText = "";
            let priceDropAmount = 0;

            if (priceDropped) {
                priceDropAmount = oldPrice - numPrice;
                badgeText = "Price Drop Alert!";
                badgeType = "warning";
                detailsText = `Dropped from ₹${oldPrice.toLocaleString("en-IN")} to ₹${numPrice.toLocaleString("en-IN")} · Save ₹${priceDropAmount.toLocaleString("en-IN")} at ${targetStoreName}`;
            } else if (action === "created") {
                badgeText = "New Stock Added";
                badgeType = "teal";
                detailsText = `${inventoryItem.stock_count} ${inventoryItem.stock_count === 1 ? "unit" : "units"} available · ₹${numPrice.toLocaleString("en-IN")} at ${targetStoreName}`;
            } else if (oldStock === 0 && stockAdded) {
                badgeText = "Back in Stock!";
                badgeType = "teal";
                detailsText = `${inventoryItem.stock_count} ${inventoryItem.stock_count === 1 ? "unit" : "units"} back in stock · ₹${numPrice.toLocaleString("en-IN")} at ${targetStoreName}`;
            } else if (stockAdded) {
                badgeText = "Restocked!";
                badgeType = "teal";
                detailsText = `Added ${numStock} ${numStock === 1 ? "unit" : "units"} (${inventoryItem.stock_count} left) · ₹${numPrice.toLocaleString("en-IN")}`;
            } else {
                badgeText = "Price Updated";
                badgeType = "warning";
                detailsText = `Updated from ₹${oldPrice.toLocaleString("en-IN")} to ₹${numPrice.toLocaleString("en-IN")} at ${targetStoreName}`;
            }

            const stockNote =
                inventoryItem.stock_count <= 2
                    ? `${inventoryItem.stock_count} Left`
                    : `${inventoryItem.stock_count} In Stock`;

            // Resolve product photo for the radar card
            const prodImgRes = await client.query(
                `SELECT image_url FROM products WHERE id = $1`,
                [productId]
            );
            const radarImage = cleanImage || prodImgRes.rows[0]?.image_url || null;

            // Create radar alerts for shoppers in this store's city
            const shoppersRes = await client.query(
                `SELECT id FROM users
                 WHERE role = 'shopper'
                   AND (city ILIKE $1 OR city IS NULL)`,
                [targetStoreCity]
            );

            for (const shopper of shoppersRes.rows) {
                await client.query(
                    `INSERT INTO radar (
                        user_id, product_id, product_name, store_name,
                        badge_text, badge_type, details_text, stock_note,
                        price_drop_amount, target_price, image_url
                     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                    [
                        shopper.id,
                        productId,
                        cleanName,
                        targetStoreName,
                        badgeText,
                        badgeType,
                        detailsText,
                        stockNote,
                        priceDropAmount,
                        numPrice,
                        radarImage,
                    ]
                );
            }
        }

        await client.query("COMMIT");

        return res.status(action === "created" ? 201 : 200).json({
            success: true,
            action,
            productCreated,
            message:
                action === "updated"
                    ? `Product already in your store — stock updated to ${inventoryItem.stock_count}.`
                    : "New product added to your store inventory!",
            item: inventoryItem,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error in addInventoryProduct:", error);
        return res.status(500).json({
            message: "Failed to save product. Please try again.",
        });
    } finally {
        client.release();
    }
};

module.exports = { addInventoryProduct };
