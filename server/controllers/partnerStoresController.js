const pool = require("../config/db");

// GET /api/partner/stores
// Returns ONLY stores owned by the signed-in partner (never other stores in DB).
const getPartnerStores = async (req, res) => {
    const ownerId = req.user.id;
    try {
        const { rows } = await pool.query(
            `SELECT id, name, category, city, area, address, phone, opening_hours, latitude, longitude
             FROM stores
             WHERE owner_id = $1
             ORDER BY id ASC`,
            [ownerId]
        );

        return res.status(200).json({
            ownedStores: rows,
        });
    } catch (error) {
        console.error("Error in getPartnerStores:", error);
        return res.status(500).json({
            message: "Failed to load your stores.",
        });
    }
};

// POST /api/partner/stores
// Creates a brand-new store owned by the signed-in partner account.
const createPartnerStore = async (req, res) => {
    const ownerId = req.user.id;
    const {
        name,
        category,
        area,
        city,
        address,
        phone,
        opening_hours,
        latitude,
        longitude,
    } = req.body || {};

    const cleanName = (name || "").trim();
    const cleanCategory = (category || "Electronics").trim();
    const cleanArea = (area || "").trim() || null;
    const cleanCity = (city || "").trim();
    const cleanAddress = (address || "").trim();
    const cleanPhone = (phone || "").trim() || null;
    const cleanHours = (opening_hours || "").trim() || "10:00 AM - 9:00 PM";
    const numLat = latitude !== "" && latitude != null ? Number(latitude) : null;
    const numLng = longitude !== "" && longitude != null ? Number(longitude) : null;

    if (!cleanName || !cleanCity || !cleanAddress) {
        return res.status(400).json({
            message: "Store name, city, and full address are required.",
        });
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO stores (
                name, category, area, city, address, phone, opening_hours,
                latitude, longitude, owner_id, is_verified, has_pickup_counter
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE, TRUE)
             RETURNING id, name, category, city, area, address, phone, opening_hours, latitude, longitude`,
            [
                cleanName,
                cleanCategory,
                cleanArea,
                cleanCity,
                cleanAddress,
                cleanPhone,
                cleanHours,
                Number.isNaN(numLat) ? null : numLat,
                Number.isNaN(numLng) ? null : numLng,
                ownerId,
            ]
        );

        return res.status(201).json({
            success: true,
            message: `${rows[0].name} has been added to your account!`,
            store: rows[0],
        });
    } catch (error) {
        console.error("Error in createPartnerStore:", error);
        return res.status(500).json({
            message: "Failed to add store. Please try again.",
        });
    }
};

module.exports = { getPartnerStores, createPartnerStore };
