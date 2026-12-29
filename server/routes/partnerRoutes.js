const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getPartnerStats } = require("../controllers/getPartnerStats");
const {
    getPartnerStores,
    createPartnerStore,
} = require("../controllers/partnerStoresController");

// GET /api/partner/stats -> live KPI stats for the signed-in store partner
// Optional query: ?storeId=<id>
router.get("/stats", authenticateToken, requireRole("partner"), getPartnerStats);

// GET /api/partner/stores -> ONLY stores owned by this partner
router.get("/stores", authenticateToken, requireRole("partner"), getPartnerStores);

// POST /api/partner/stores -> add a brand-new store under this partner account
router.post("/stores", authenticateToken, requireRole("partner"), createPartnerStore);

module.exports = router;
