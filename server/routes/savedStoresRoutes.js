const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getSavedStores,
    toggleSavedStore,
} = require("../controllers/savedStoresController");

// Protect all saved store routes with JWT authentication
router.use(authenticateToken);

// GET /api/saved-stores/:userId -> list of saved / visited stores for the user
router.get("/:userId", getSavedStores);

// POST /api/saved-stores/toggle -> save or unsave a store
router.post("/toggle", toggleSavedStore);

module.exports = router;
