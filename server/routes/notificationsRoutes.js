const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getNotifications,
    markAllNotificationsRead,
} = require("../controllers/getNotifications");

router.use(authenticateToken);

// GET /api/notifications
router.get("/", getNotifications);

// PATCH /api/notifications/read-all
router.patch("/read-all", markAllNotificationsRead);

module.exports = router;
