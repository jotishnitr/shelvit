const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const { getRadarAlerts } = require("../controllers/radarController");

// Protect all radar routes with JWT authentication
router.use(authenticateToken);

// GET /api/radar/:userId -> list of price & stock alerts for the user
router.get("/:userId", getRadarAlerts);

module.exports = router;
