const pool = require("../config/db");

/**
 * GET /api/partner/demand-radar
 * Optional query param: ?storeId=<id>
 *
 * Returns two real-time local insights for the logged-in store partner:
 *   1. Trending searches from `search_logs` in the partner's city (last 7 days)
 *   2. Price-match opportunities comparing the partner's `store_inventory.price`
 *      against the average city price for the same product
 */
const getLocalDemandRadar = async (req, res) => {
    const ownerId = req.user?.id;
    if (!ownerId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    let storeId = null;
    if (req.query.storeId !== undefined && req.query.storeId !== "") {
        const parsed = Number(req.query.storeId);
        if (!Number.isInteger(parsed) || parsed <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid storeId query parameter",
            });
        }
        storeId = parsed;
    }

    try {
        // 1. Find the partner's store(s) and city
        const storeRes = await pool.query(
            `SELECT id, name, city
             FROM stores
             WHERE owner_id = $1
               AND ($2::int IS NULL OR id = $2)
             ORDER BY id ASC`,
            [ownerId, storeId]
        );

        if (storeRes.rows.length === 0) {
            return res.status(200).json({
                success: true,
                city: null,
                insights: [],
            });
        }

        const primaryStore = storeRes.rows[0];
        const storeCity = primaryStore.city || "Vijayawada";
        const storeIds = storeRes.rows.map((s) => s.id);

        // 2. Signal 1: Top searched terms in the partner's city (last 7 days)
        const trendingQuery = `
            SELECT
                LOWER(TRIM(query_text)) AS term,
                MIN(TRIM(query_text)) AS display_term,
                COUNT(*)::int AS search_count
            FROM search_logs
            WHERE created_at >= NOW() - INTERVAL '7 days'
              AND (city IS NULL OR city ILIKE $1)
              AND LENGTH(TRIM(query_text)) >= 2
            GROUP BY LOWER(TRIM(query_text))
            ORDER BY search_count DESC, MAX(created_at) DESC
            LIMIT 2;
        `;

        // 3. Signal 2: Price-match comparison vs. city average for same product
        const priceQuery = `
            WITH city_avg AS (
                SELECT
                    si.product_id,
                    AVG(si.price) AS avg_price,
                    COUNT(DISTINCT si.store_id)::int AS store_count
                FROM store_inventory si
                INNER JOIN stores s ON s.id = si.store_id
                WHERE s.city ILIKE $1
                GROUP BY si.product_id
            )
            SELECT
                p.id AS product_id,
                p.name AS product_name,
                my_si.price::numeric AS my_price,
                ROUND(ca.avg_price::numeric, 0) AS city_avg_price,
                ROUND((my_si.price - ca.avg_price)::numeric, 0) AS price_diff,
                ca.store_count
            FROM store_inventory my_si
            INNER JOIN products p ON p.id = my_si.product_id
            INNER JOIN city_avg ca ON ca.product_id = my_si.product_id
            WHERE my_si.store_id = ANY($2::int[])
              AND ca.store_count >= 2
            ORDER BY ABS(my_si.price - ca.avg_price) DESC
            LIMIT 2;
        `;

        const [trendingRes, priceRes] = await Promise.all([
            pool.query(trendingQuery, [storeCity]),
            pool.query(priceQuery, [storeCity, storeIds]),
        ]);

        const insights = [];

        trendingRes.rows.forEach((row, index) => {
            const count = Number(row.search_count || 0);
            insights.push({
                id: `search-${index + 1}`,
                type: "search",
                prefix: `${count} nearby ${count === 1 ? "shopper" : "shoppers"}`,
                middle: " searched for ",
                highlight: row.display_term,
                suffix: ` in ${storeCity}`,
                actionLabel: "Adjust Stock / Price",
                query: row.display_term,
                count,
            });
        });

        priceRes.rows.forEach((row, index) => {
            const diff = Number(row.price_diff || 0);
            const absDiff = Math.abs(diff).toLocaleString("en-IN");
            const isBelow = diff < 0;
            const isEqual = diff === 0;

            insights.push({
                id: `price-${row.product_id}-${index + 1}`,
                type: "price",
                prefix: isBelow
                    ? "Price-match advantage: "
                    : isEqual
                    ? "Competitive pricing: "
                    : "Price-match alert: ",
                highlight: row.product_name,
                middle: " is ",
                accentValue: isEqual
                    ? "at city avg"
                    : `₹${absDiff} ${isBelow ? "below" : "above"}`,
                suffix: isEqual ? ` in ${storeCity}` : ` ${storeCity} avg`,
                actionLabel: isBelow ? "Promote Booking" : "Review Price",
                productId: row.product_id,
                myPrice: Number(row.my_price),
                cityAvgPrice: Number(row.city_avg_price),
                priceDiff: diff,
            });
        });

        return res.status(200).json({
            success: true,
            city: storeCity,
            insights,
        });
    } catch (error) {
        console.error("Error in getLocalDemandRadar:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load local demand radar insights",
        });
    }
};

module.exports = { getLocalDemandRadar };
