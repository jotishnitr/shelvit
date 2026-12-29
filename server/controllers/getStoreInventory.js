const pool = require("../config/db");

// GET /api/stores/:storeId/inventory
// Returns all products listed in `store_inventory` for the selected store.
const getStoreInventory = async (req, res) => {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
        return res.status(400).json({ message: "Invalid store ID." });
    }

    try {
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
                p.name,
                p.brand,
                p.model_number,
                p.category,
                p.edition_specs,
                p.image_url
            FROM store_inventory si
            INNER JOIN products p ON p.id = si.product_id
            WHERE si.store_id = $1
            ORDER BY si.stock_count DESC, p.name ASC;
        `;

        const { rows } = await pool.query(query, [storeId]);

        return res.status(200).json({
            storeId,
            count: rows.length,
            products: rows.map((r) => ({
                inventory_id: r.inventory_id,
                store_id: r.store_id,
                product_id: r.product_id,
                name: r.name,
                brand: r.brand || "",
                model_number: r.model_number || "",
                category: r.category || "Electronics",
                edition_specs: r.edition_specs || "",
                image_url: r.image_url || "",
                price: Number(r.price),
                mrp: r.mrp != null ? Number(r.mrp) : null,
                advance_amount: Number(r.advance_amount || 250),
                stock_count: Number(r.stock_count),
                product_info_by_store: r.product_info_by_store || "",
            })),
        });
    } catch (error) {
        console.error("Error in getStoreInventory:", error);
        return res.status(500).json({
            message: "Failed to load store inventory.",
        });
    }
};

module.exports = { getStoreInventory };
