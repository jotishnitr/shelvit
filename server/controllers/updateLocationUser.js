const pool = require("../config/db");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
            SELECT id, name, email, role, city, address, latitude, longitude, search_radius_km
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

/**
 * PUT /api/users/profile
 * Updates the logged-in user's name, email, city, address, and/or search_radius_km.
 */
async function updateUserProfile(req, res) {
    const userId = Number(req.user?.id);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const { name, email, city, address, search_radius_km } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ error: "Name is required" });
    }

    const cleanName = name.trim();
    const cleanEmail =
        typeof email === "string" && email.trim()
            ? email.trim().toLowerCase()
            : null;

    if (cleanEmail && !emailRegex.test(cleanEmail)) {
        return res.status(400).json({ error: "Please enter a valid email address" });
    }

    const cleanCity =
        typeof city === "string" ? city.trim() || null : null;
    const cleanAddress =
        typeof address === "string" ? address.trim() || null : null;

    let cleanRadius = null;
    if (search_radius_km !== undefined && search_radius_km !== null && search_radius_km !== "") {
        const parsed = Number(search_radius_km);
        if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100) {
            return res.status(400).json({ error: "Search radius must be between 1 and 100 km" });
        }
        cleanRadius = Math.round(parsed);
    }

    try {
        if (cleanEmail) {
            const existing = await pool.query(
                `SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2`,
                [cleanEmail, userId]
            );
            if (existing.rows.length > 0) {
                return res.status(409).json({
                    error: "That email is already used by another account",
                });
            }
        }

        const { rows } = await pool.query(
            `UPDATE users
             SET name = $1,
                 email = COALESCE($2, email),
                 city = $3,
                 address = $4,
                 search_radius_km = COALESCE($5, search_radius_km)
             WHERE id = $6
             RETURNING id, name, email, role, city, address, search_radius_km;`,
            [cleanName, cleanEmail, cleanCity, cleanAddress, cleanRadius, userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json({
            message: "Profile updated successfully",
            user: rows[0],
        });
    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({
                error: "That email is already used by another account",
            });
        }
        console.error("Error in updateUserProfile:", err);
        return res.status(500).json({ error: "Failed to update profile details" });
    }
}

module.exports = {
    getUserProfile,
    updateUserProfile,
    getUserLocation,
    updateLocationUser,
};
