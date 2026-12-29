const pool = require("../config/db");

// GET /api/partner/inventory
// Optional query params: ?q=<search>&category=<name>&status=<all|in_stock|low_stock|out_of_stock>
// Returns all listed products for the logged-in store partner from store_inventory.
const getPartnerInventory = async (req, res) => {
    const ownerId = req.user.id;
    const rawStoreId = req.query.storeId;
    const storeId =
        rawStoreId !== undefined && rawStoreId !== "" ? Number(rawStoreId) : null;
    if (storeId !== null && (!Number.isInteger(storeId) || storeId <= 0)) {
        return res.status(400).json({ message: "Invalid storeId." });
    }

    const search = (req.query.q || "").trim();
    const category = (req.query.category || "").trim();
    const status = (req.query.status || "all").trim().toLowerCase();

    const conditions = ["s.owner_id = $1", "($2::int IS NULL OR s.id = $2)"];
    const values = [ownerId, storeId];

    if (search) {
        values.push(`%${search}%`);
        const idx = values.length;
        conditions.push(
            `(p.name ILIKE $${idx} OR COALESCE(p.brand, '') ILIKE $${idx} OR COALESCE(p.model_number, '') ILIKE $${idx})`
        );
    }

    if (category && category.toLowerCase() !== "all") {
        values.push(category);
        conditions.push(`p.category ILIKE $${values.length}`);
    }

    if (status === "in_stock") {
        conditions.push("si.stock_count > 0");
    } else if (status === "low_stock") {
        conditions.push(
            "si.stock_count > 0 AND si.stock_count <= COALESCE(s.low_stock_threshold, 2)"
        );
    } else if (status === "out_of_stock") {
        conditions.push("si.stock_count = 0");
    }

    const query = `
        SELECT
            si.id AS inventory_id,
            si.store_id,
            si.product_id,
            si.price,
            si.mrp,
            si.advance_amount,
            si.stock_count,
            si.product_info_by_store,
            si.updated_at,
            p.name,
            p.brand,
            p.model_number,
            p.category,
            p.edition_specs,
            p.image_url,
            s.name AS store_name,
            COALESCE((
                SELECT COUNT(*)::int
                FROM bookings b
                WHERE b.store_id = si.store_id
                  AND b.product_id = si.product_id
                  AND COALESCE(b.status, '') IN ('ready_for_pickup', 'pending', 'shelf_check', 'confirmed')
            ), 0) AS booked_count
        FROM store_inventory si
        INNER JOIN stores s ON s.id = si.store_id
        INNER JOIN products p ON p.id = si.product_id
        WHERE ${conditions.join(" AND ")}
        ORDER BY si.stock_count ASC, p.name ASC;
    `;

    try {
        const { rows } = await pool.query(query, values);

        const items = rows.map((row) => ({
            inventory_id: row.inventory_id,
            store_id: row.store_id,
            store_name: row.store_name,
            product_id: row.product_id,
            name: row.name,
            brand: row.brand || "",
            model_number: row.model_number || "",
            category: row.category || "General",
            edition_specs: row.edition_specs || "",
            image_url: row.image_url || "",
            price: Number(row.price),
            mrp: row.mrp != null ? Number(row.mrp) : null,
            advance_amount: Number(row.advance_amount || 250),
            stock_count: Number(row.stock_count),
            booked_count: Number(row.booked_count || 0),
            product_info_by_store: row.product_info_by_store || "",
            updated_at: row.updated_at,
        }));

        return res.status(200).json({
            count: items.length,
            items,
        });
    } catch (error) {
        console.error("Error in getPartnerInventory:", error);
        return res.status(500).json({
            message: "Failed to load store inventory",
        });
    }
};

module.exports = { getPartnerInventory };
