const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getUserProfile,
    updateUserProfile,
    getUserLocation,
    updateLocationUser,
} = require("../controllers/updateLocationUser");

// Protect all user profile & location routes with JWT authentication
router.use(authenticateToken);

// PUT /api/users/profile -> update logged-in user's profile details
router.put("/profile", updateUserProfile);

// GET /api/users/:userId/profile -> get user's profile details & saved location
router.get("/:userId/profile", getUserProfile);

// GET /api/users/:userId/location -> get user's saved location
router.get("/:userId/location", getUserLocation);

// PUT /api/users/:userId/location -> update user's location
router.put("/:userId/location", updateLocationUser);

module.exports = router;
