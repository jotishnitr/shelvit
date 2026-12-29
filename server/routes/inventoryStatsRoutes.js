const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getInventoryStats } = require("../controllers/getInventoryStats");

// GET /api/partner/inventory-stats
router.get("/", authenticateToken, requireRole("partner"), getInventoryStats);

module.exports = router;
