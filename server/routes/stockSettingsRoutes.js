const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const {
    getStockSettings,
    updateStockSettings,
} = require("../controllers/stockSettingsController");

// GET /api/partner/stock-settings
router.get("/", authenticateToken, requireRole("partner"), getStockSettings);

// PUT /api/partner/stock-settings
router.put("/", authenticateToken, requireRole("partner"), updateStockSettings);

module.exports = router;
