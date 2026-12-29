const pool = require("../config/db");

// GET /api/partner/stock-settings?storeId=<id>
const getStockSettings = async (req, res) => {
    const ownerId = req.user.id;
    const rawStoreId = req.query.storeId;
    const storeId =
        rawStoreId !== undefined && rawStoreId !== "" ? Number(rawStoreId) : null;

    if (storeId !== null && (!Number.isInteger(storeId) || storeId <= 0)) {
        return res.status(400).json({ message: "Invalid storeId." });
    }

    try {
        const { rows } = await pool.query(
            `SELECT id, name, low_stock_threshold, low_stock_alerts_enabled
             FROM stores
             WHERE owner_id = $1
               AND ($2::int IS NULL OR id = $2)
             ORDER BY id ASC
             LIMIT 1`,
            [ownerId, storeId]
        );

        if (rows.length === 0) {
            return res.status(200).json({
                threshold: 2,
                alertsEnabled: true,
            });
        }

        return res.status(200).json({
            storeId: rows[0].id,
            storeName: rows[0].name,
            threshold: Number(rows[0].low_stock_threshold ?? 2),
            alertsEnabled: Boolean(rows[0].low_stock_alerts_enabled),
        });
    } catch (error) {
        console.error("Error in getStockSettings:", error);
        return res.status(500).json({
            message: "Failed to load low-stock alert settings",
        });
    }
};

// PUT /api/partner/stock-settings
const updateStockSettings = async (req, res) => {
    const ownerId = req.user.id;
    const { storeId: rawStoreId, threshold, alertsEnabled } = req.body || {};
    const storeId =
        rawStoreId !== undefined && rawStoreId !== "" && rawStoreId !== null
            ? Number(rawStoreId)
            : null;

    if (storeId !== null && (!Number.isInteger(storeId) || storeId <= 0)) {
        return res.status(400).json({ message: "Invalid storeId." });
    }

    const numThreshold = Number(threshold);
    if (!Number.isInteger(numThreshold) || numThreshold < 1 || numThreshold > 100) {
        return res.status(400).json({
            message: "Please enter a valid number between 1 and 100.",
        });
    }

    const enabled = Boolean(alertsEnabled);

    try {
        const { rows } = await pool.query(
            `UPDATE stores
             SET low_stock_threshold = $1,
                 low_stock_alerts_enabled = $2
             WHERE owner_id = $3
               AND ($4::int IS NULL OR id = $4)
             RETURNING id, name, low_stock_threshold, low_stock_alerts_enabled`,
            [numThreshold, enabled, ownerId, storeId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "No store linked to your partner account.",
            });
        }

        return res.status(200).json({
            message: "Alert settings saved!",
            threshold: Number(rows[0].low_stock_threshold),
            alertsEnabled: Boolean(rows[0].low_stock_alerts_enabled),
        });
    } catch (error) {
        console.error("Error in updateStockSettings:", error);
        return res.status(500).json({
            message: "Failed to save alert settings.",
        });
    }
};

module.exports = { getStockSettings, updateStockSettings };
