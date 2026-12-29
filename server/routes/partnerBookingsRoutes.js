const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const { getPartnerBookings } = require("../controllers/getPartnerBookings");
const { assignCounterBay } = require("../controllers/assignCounterBay");
const {
    extendPartnerBooking,
    releasePartnerBooking,
} = require("../controllers/partnerBookingActions");
const {
    verifyBookingQr,
    completeBooking,
} = require("../controllers/verifyQrController");

// GET /api/partner/bookings -> list & search all bookings for the partner's store(s)
router.get("/", authenticateToken, requireRole("partner"), getPartnerBookings);

// POST /api/partner/bookings/verify-qr -> verify scanned QR booking code
router.post(
    "/verify-qr",
    authenticateToken,
    requireRole("partner"),
    verifyBookingQr
);

// PATCH /api/partner/bookings/:bookingId/complete -> mark booking as "done"
router.patch(
    "/:bookingId/complete",
    authenticateToken,
    requireRole("partner"),
    completeBooking
);

// PATCH /api/partner/bookings/:bookingId/assign-bay -> assign a shelf/bay & mark ready
router.patch(
    "/:bookingId/assign-bay",
    authenticateToken,
    requireRole("partner"),
    assignCounterBay
);

// PATCH /api/partner/bookings/:bookingId/extend -> extend hold expiry by +2 hours
router.patch(
    "/:bookingId/extend",
    authenticateToken,
    requireRole("partner"),
    extendPartnerBooking
);

// PATCH /api/partner/bookings/:bookingId/release -> cancel booking & restore +1 stock
router.patch(
    "/:bookingId/release",
    authenticateToken,
    requireRole("partner"),
    releasePartnerBooking
);

module.exports = router;
