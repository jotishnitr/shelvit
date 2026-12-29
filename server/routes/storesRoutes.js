const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const { getSearchedStores } = require("../controllers/getSearchedStores");
const { getStoreInventory } = require("../controllers/getStoreInventory");

// Protect all store routes with JWT authentication
router.use(authenticateToken);

// GET /api/stores?q=...&radius=10&verified=true&minRating=4.5&category=...&sort=nearest
router.get("/", getSearchedStores);

// GET /api/stores/:storeId/inventory -> all products in that store's store_inventory
router.get("/:storeId/inventory", getStoreInventory);

module.exports = router;
