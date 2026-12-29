const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { addInventoryProduct } = require("../controllers/addInventoryProduct");
const { getPartnerInventory } = require("../controllers/getPartnerInventory");

// GET /api/partner/inventory -> list & filter products in the partner's store
router.get("/", authenticateToken, requireRole("partner"), getPartnerInventory);

// POST /api/partner/inventory/add -> add or update product & stock count
router.post("/add", authenticateToken, requireRole("partner"), addInventoryProduct);

module.exports = router;
