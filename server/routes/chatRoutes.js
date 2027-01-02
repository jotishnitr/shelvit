const express = require("express");
const authenticateToken = require("../middlewares/authMiddleware");
const {
    getUnreadChatCounts,
    getChatMessages,
    postChatMessage,
} = require("../controllers/chatController");

const router = express.Router();

// Protect all chat routes with auth cookie / JWT
router.use(authenticateToken);

// GET /api/chat/unread?role=user|store -> unread counts grouped by booking_id
router.get("/unread", getUnreadChatCounts);

// GET /api/chat/:bookingId -> fetch message history for a booking
router.get("/:bookingId", getChatMessages);

// POST /api/chat/:bookingId -> send a new chat message and push via WebSocket
router.post("/:bookingId", postChatMessage);

module.exports = router;
