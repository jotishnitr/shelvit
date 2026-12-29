const pool = require("../config/db");

/**
 * GET /api/users/:userId/profile
 * Returns profile details and saved location for a user (never includes password).
 */
async function getUserProfile(req, res) {
    const userId = Number(req.user?.id || req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT id, name, email, city, address, latitude, longitude, search_radius_km
            FROM users
            WHERE id = $1;
        `;
        const { rows } = await pool.query(query, [userId]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json(rows[0]);
    } catch (err) {
        console.error("Error in getUserProfile:", err);
        return res.status(500).json({ error: "Failed to fetch user profile" });
    }
}

/**
 * GET /api/users/:userId/location
 * Returns the saved location and search radius for a user.
 */
async function getUserLocation(req, res) {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    try {
        const query = `
            SELECT id, city, address, latitude, longitude, search_radius_km
            FROM users
            WHERE id = $1;
        `;
        const { rows } = await pool.query(query, [userId]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json(rows[0]);
    } catch (err) {
        console.error("Error in getUserLocation:", err);
        return res.status(500).json({ error: "Failed to fetch user location" });
    }
}

/**
 * PUT /api/users/:userId/location
 * Updates latitude, longitude, city, address, and/or search_radius_km for a user.
 */
async function updateLocationUser(req, res) {
    const userId = Number(req.params.userId || req.body.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ error: "Valid userId is required" });
    }

    const {
        latitude = null,
        longitude = null,
        city = null,
        address = null,
        search_radius_km = null,
    } = req.body;

    try {
        const checkQuery = `
            SELECT id
            FROM users
            WHERE id = $1;
        `;
        const userResult = await pool.query(checkQuery, [userId]);

        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        const updateQuery = `
            UPDATE users
            SET
                latitude = COALESCE($1, latitude),
                longitude = COALESCE($2, longitude),
                city = COALESCE($3, city),
                address = COALESCE($4, address),
                search_radius_km = COALESCE($5, search_radius_km)
            WHERE id = $6
            RETURNING id, latitude, longitude, city, address, search_radius_km;
        `;

        const { rows } = await pool.query(updateQuery, [
            latitude,
            longitude,
            city,
            address,
            search_radius_km,
            userId,
        ]);

        return res.status(200).json(rows[0]);
    } catch (err) {
        console.error("Error in updateLocationUser:", err);
        return res.status(500).json({ error: "Failed to update your location details" });
    }
}

module.exports = {
    getUserProfile,
    getUserLocation,
    updateLocationUser,
};
