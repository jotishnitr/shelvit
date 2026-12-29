const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getPickupStats } = require("../controllers/getPickupStats");

// GET /api/partner/pickup-stats
router.get("/", authenticateToken, requireRole("partner"), getPickupStats);

module.exports = router;
