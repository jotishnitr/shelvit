const express = require("express");
const authenticateToken = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");
const {
    postBookingRequest,
    getPartnerBookingRequests,
    updateBookingRequest,
} = require("../controllers/bookingRequestsController");

const router = express.Router();

// Protect all booking request routes with auth cookie / JWT
router.use(authenticateToken);

// POST /api/booking-requests -> shopper submits a new hold request
router.post("/", postBookingRequest);

// GET /api/booking-requests/partner?storeId=... -> partner views pending requests
router.get("/partner", requireRole("partner"), getPartnerBookingRequests);

// PATCH /api/booking-requests/:id/respond -> partner accepts or rejects a request
router.patch("/:id/respond", requireRole("partner"), updateBookingRequest);

module.exports = router;