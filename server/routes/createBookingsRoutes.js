const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const { createBooking } = require("../controllers/createBookingsController");

// Protect booking creation with JWT authentication
router.use(authenticateToken);

// POST /api/create-booking -> create booking using token's user id
router.post("/", createBooking);

// POST /api/create-booking/:userId -> create booking for specified user id
router.post("/:userId", createBooking);

module.exports = router;
