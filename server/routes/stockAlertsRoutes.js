const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getStockAlerts } = require("../controllers/getStockAlerts");

// GET /api/partner/stock-alerts
// Optional query params: ?storeId=<id>&threshold=<num>
router.get("/", authenticateToken, requireRole("partner"), getStockAlerts);

module.exports = router;
