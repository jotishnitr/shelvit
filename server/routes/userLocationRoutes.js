const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getUserProfile,
    getUserLocation,
    updateLocationUser,
} = require("../controllers/updateLocationUser");

// Protect all user profile & location routes with JWT authentication
router.use(authenticateToken);

// GET /api/users/:userId/profile -> get user's profile details & saved location
router.get("/:userId/profile", getUserProfile);

// GET /api/users/:userId/location -> get user's saved location
router.get("/:userId/location", getUserLocation);

// PUT /api/users/:userId/location -> update user's location
router.put("/:userId/location", updateLocationUser);

module.exports = router;
