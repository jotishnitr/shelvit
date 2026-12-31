const express = require("express");
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getBookingSummary,
    getUserBookings,
    getPastBookings,
    extendBooking,
    createBooking,
} = require("../controllers/bookingsController");

const router = express.Router();

// Protect all booking routes with JWT authentication
router.use(authenticateToken);

// GET /api/bookings/summary/:userId -> booking counts & total advance paid
router.get("/summary/:userId", getBookingSummary);

// GET /api/bookings/getUserBookings/:userId -> list of active bookings
router.get("/getUserBookings/:userId", getUserBookings);

// GET /api/bookings/past/:userId -> list of completed & cancelled bookings
router.get("/past/:userId", getPastBookings);

// PATCH /api/bookings/:bookingId/extend -> extend booking expiry by +2 hours
router.patch("/:bookingId/extend", extendBooking);

// POST /api/bookings/createBooking/:userId -> create a new booking
router.post("/createBooking/:userId", createBooking);

module.exports = router;
