const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getSearchedProducts,
    getSearchSuggestions,
} = require("../controllers/getSearchedProducts");

// Protected live autocomplete suggestions
router.get("/SearchProducts/suggestions", authenticateToken, getSearchSuggestions);

// Protected product search route
router.get("/SearchProducts/getSearchedProducts", authenticateToken, getSearchedProducts);

module.exports = router;
