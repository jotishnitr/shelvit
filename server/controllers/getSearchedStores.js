const pool = require("../config/db");
const { calculateDistanceKm } = require("../utils/distance");

/**
 * Search and filter nearby stores from PostgreSQL.
 * Query params:
 *   - q: search text (matches name, area, city, category, or address)
 *   - lat, lng: user coordinates for live Haversine distance calculation
 *   - radius: max distance in km (applied when lat & lng are provided)
 *   - verified: "true"
 *   - minRating: minimum star rating
 *   - hasPickup: "true"
 *   - category: filter by category
 *   - sort: "nearest" | "rating" | "name"
 */
async function getSearchedStores(req, res) {
    const searchText = (req.query.q || "").trim();
    const userLat = req.query.lat ? Number(req.query.lat) : null;
    const userLng = req.query.lng ? Number(req.query.lng) : null;
    const radius = req.query.radius ? Number(req.query.radius) : null;
    const verified = req.query.verified === "true";
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const hasPickup = req.query.hasPickup === "true";
    const category = (req.query.category || "").trim();
    const sort = (req.query.sort || "nearest").trim();

    const conditions = [];
    const values = [];

    if (searchText) {
        values.push(`%${searchText}%`);
        const idx = values.length;
        conditions.push(`(
            name ILIKE $${idx}
            OR area ILIKE $${idx}
            OR city ILIKE $${idx}
            OR category ILIKE $${idx}
            OR address ILIKE $${idx}
        )`);
    }

    if (verified) {
        conditions.push(`is_verified = true`);
    }

    if (minRating !== null && !Number.isNaN(minRating)) {
        values.push(minRating);
        conditions.push(`rating >= $${values.length}`);
    }

    if (hasPickup) {
        conditions.push(`has_pickup_counter = true`);
    }

    if (category && category.toLowerCase() !== "all") {
        values.push(`%${category}%`);
        conditions.push(`category ILIKE $${values.length}`);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    let orderByClause = "ORDER BY id ASC";
    if (sort === "rating") {
        orderByClause = "ORDER BY rating DESC NULLS LAST";
    } else if (sort === "name") {
        orderByClause = "ORDER BY name ASC";
    }

    const query = `
        SELECT *
        FROM stores
        ${whereClause}
        ${orderByClause};
    `;

    try {
        const { rows } = await pool.query(query, values);

        const hasValidCoords =
            userLat !== null &&
            userLng !== null &&
            !Number.isNaN(userLat) &&
            !Number.isNaN(userLng);

        let results = rows;

        if (hasValidCoords) {
            results = rows.map((store) => {
                const sLat = Number(store.latitude);
                const sLng = Number(store.longitude);
                const distance_km =
                    store.latitude != null &&
                    store.longitude != null &&
                    !Number.isNaN(sLat) &&
                    !Number.isNaN(sLng)
                        ? calculateDistanceKm(userLat, userLng, sLat, sLng)
                        : null;

                return { ...store, distance_km };
            });

            if (radius !== null && !Number.isNaN(radius) && radius > 0) {
                results = results.filter(
                    (s) => s.distance_km !== null && s.distance_km <= radius
                );
            }

            if (sort === "nearest") {
                results.sort(
                    (a, b) =>
                        (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity)
                );
            }
        }

        return res.status(200).json(results);
    } catch (err) {
        console.error("Error in getSearchedStores:", err);
        return res.status(500).json({ error: "Failed to search stores" });
    }
}

module.exports = {
    getSearchedStores,
};
