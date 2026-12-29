const pool = require("../config/db");
const { calculateDistanceKm } = require("../utils/distance");

/**
 * Upgraded Amazon-style Phase 1 search:
 *   1. Full-text search (`search_vector` + `plainto_tsquery`)
 *   2. Exact/partial keyword match (`ILIKE`)
 *   3. Typo-tolerant fuzzy match (`pg_trgm` `word_similarity` + `similarity`)
 *   4. Smart ranking (text relevance + fuzzy score + in-stock boost)
 *   5. Live Haversine distance & radius filtering
 */
async function getSearchedProducts(req, res) {
    const searchText = (req.query.q || "").trim();
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const city = (req.query.city || "").trim();
    const userLat = req.query.lat ? Number(req.query.lat) : null;
    const userLng = req.query.lng ? Number(req.query.lng) : null;
    const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : null;

    const conditions = [];
    const values = [];
    let scoreExpr = "0";

    if (searchText) {
        values.push(searchText);
        const qIdx = values.length; // exact text for tsquery & pg_trgm

        values.push(`%${searchText}%`);
        const likeIdx = values.length; // wildcard for ILIKE

        conditions.push(`(
            p.search_vector @@ plainto_tsquery('english', $${qIdx})
            OR p.name ILIKE $${likeIdx}
            OR p.brand ILIKE $${likeIdx}
            OR p.model_number ILIKE $${likeIdx}
            OR p.category ILIKE $${likeIdx}
            OR p.edition_specs ILIKE $${likeIdx}
            OR s.name ILIKE $${likeIdx}
            OR s.city ILIKE $${likeIdx}
            OR word_similarity($${qIdx}, p.name) > 0.3
            OR similarity(p.brand, $${qIdx}) > 0.3
            OR similarity(p.category, $${qIdx}) > 0.35
        )`);

        scoreExpr = `(
            ts_rank(p.search_vector, plainto_tsquery('english', $${qIdx})) * 2
            + GREATEST(
                word_similarity($${qIdx}, p.name),
                similarity(COALESCE(p.brand, ''), $${qIdx}),
                similarity(COALESCE(p.category, ''), $${qIdx})
            )
            + CASE WHEN si.stock_count > 0 THEN 0.25 ELSE 0 END
        )`;
    }

    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
        values.push(maxPrice);
        conditions.push(`si.price <= $${values.length}`);
    }

    if (city) {
        values.push(city);
        conditions.push(`s.city ILIKE $${values.length}`);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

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
            p.image_url,
            s.name AS store_name,
            s.address AS store_address,
            s.area,
            s.city,
            s.opening_hours,
            s.latitude,
            s.longitude,
            ROUND((${scoreExpr})::numeric, 3) AS relevance_score
        FROM store_inventory si
        INNER JOIN products p ON p.id = si.product_id
        INNER JOIN stores s ON s.id = si.store_id
        ${whereClause}
        ORDER BY relevance_score DESC, si.price ASC;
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
            results = rows.map((row) => {
                const sLat = Number(row.latitude);
                const sLng = Number(row.longitude);
                const distance_km =
                    row.latitude != null &&
                    row.longitude != null &&
                    !Number.isNaN(sLat) &&
                    !Number.isNaN(sLng)
                        ? calculateDistanceKm(userLat, userLng, sLat, sLng)
                        : null;

                return { ...row, distance_km };
            });

            if (
                maxDistance !== null &&
                !Number.isNaN(maxDistance) &&
                maxDistance > 0
            ) {
                results = results.filter(
                    (item) =>
                        item.distance_km !== null &&
                        item.distance_km <= maxDistance
                );
            }
        }

        // Log search term in background for Partner Local Demand Radar
        if (searchText.length >= 2) {
            const logCity = city || (results[0]?.city ?? "Vijayawada");
            const logUserId = req.user?.id || null;
            pool.query(
                `INSERT INTO search_logs (query_text, city, user_id) VALUES ($1, $2, $3)`,
                [searchText, logCity, logUserId]
            ).catch((logErr) =>
                console.error("Failed to log search query:", logErr.message)
            );
        }

        return res.status(200).json(results);
    } catch (error) {
        console.error("Error in getSearchedProducts:", error);
        return res.status(500).json({ error: "Failed to search products" });
    }
}

/**
 * Live autocomplete suggestions endpoint (fast, typo-tolerant).
 * GET /api/SearchProducts/suggestions?q=sny
 */
async function getSearchSuggestions(req, res) {
    const searchText = (req.query.q || "").trim();
    if (!searchText) {
        return res.status(200).json([]);
    }

    const query = `
        SELECT
            id,
            name,
            brand,
            category,
            GREATEST(
                word_similarity($1, name),
                similarity(COALESCE(brand, ''), $1),
                similarity(COALESCE(category, ''), $1)
            ) AS score
        FROM products
        WHERE
            name ILIKE $2
            OR brand ILIKE $2
            OR category ILIKE $2
            OR word_similarity($1, name) > 0.25
            OR similarity(COALESCE(brand, ''), $1) > 0.3
        ORDER BY score DESC, name ASC
        LIMIT 6;
    `;

    try {
        const { rows } = await pool.query(query, [searchText, `%${searchText}%`]);
        return res.status(200).json(rows);
    } catch (error) {
        console.error("Error in getSearchSuggestions:", error);
        return res.status(500).json({ error: "Failed to fetch suggestions" });
    }
}

module.exports = {
    getSearchedProducts,
    getSearchSuggestions,
};
