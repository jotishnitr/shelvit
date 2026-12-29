const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getLocalDemandRadar } = require("../controllers/getLocalDemandRadar");

// GET /api/partner/demand-radar
// Optional query param: ?storeId=<id>
router.get("/", authenticateToken, requireRole("partner"), getLocalDemandRadar);

module.exports = router;
