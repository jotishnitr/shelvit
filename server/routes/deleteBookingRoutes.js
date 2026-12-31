const express = require("express");
const authenticateToken = require("../middlewares/authMiddleware");
const { deleteBooking } = require("../controllers/deleteBookingsContoller");

const router = express.Router();

// Protect route with auth cookie / JWT
router.use(authenticateToken);

// DELETE /api/bookings/:bookingId -> cancel an active booking owned by the user
router.delete("/:bookingId", deleteBooking);

module.exports = router;
