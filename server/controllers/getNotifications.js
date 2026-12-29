const pool = require("../config/db");

// GET /api/notifications
// Returns the signed-in user's newest notifications and unread count.
const getNotifications = async (req, res) => {
    const userId = req.user.id;
    try {
        const { rows } = await pool.query(
            `SELECT id, title, message, type, is_read, created_at
             FROM notifications
             WHERE user_id = $1
             ORDER BY created_at DESC, id DESC
             LIMIT 20`,
            [userId]
        );

        const unreadCount = rows.filter((n) => !n.is_read).length;

        return res.status(200).json({
            unreadCount,
            notifications: rows,
        });
    } catch (error) {
        console.error("Error in getNotifications:", error);
        return res.status(500).json({
            message: "Failed to load notifications.",
        });
    }
};

// PATCH /api/notifications/read-all
// Marks all of the signed-in user's notifications as read.
const markAllNotificationsRead = async (req, res) => {
    const userId = req.user.id;
    try {
        await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE user_id = $1 AND is_read = FALSE`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
        });
    } catch (error) {
        console.error("Error in markAllNotificationsRead:", error);
        return res.status(500).json({
            message: "Failed to update notifications.",
        });
    }
};

module.exports = { getNotifications, markAllNotificationsRead };
