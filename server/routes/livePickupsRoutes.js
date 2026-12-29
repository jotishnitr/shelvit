const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getLivePickups } = require("../controllers/getLivePickups");

// GET /api/partner/live-pickups
// Optional query params: ?storeId=<id>&filter=<all|shelf_check|ready_for_pickup|expiring>
router.get("/", authenticateToken, requireRole("partner"), getLivePickups);

module.exports = router;
