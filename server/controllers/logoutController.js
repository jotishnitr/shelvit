const crypto = require("crypto");
const pool = require("../config/db");
const { extractToken } = require("../middlewares/authMiddleware");

/**
 * POST /api/auth/logout
 * Deletes the caller's session from the database and clears the HttpOnly cookie.
 */
const logout = async (req, res) => {
    try {
        const token = extractToken(req);
        if (token) {
            const tokenHash = crypto
                .createHash("sha256")
                .update(token)
                .digest("hex");

            await pool.query(
                `DELETE FROM sessions WHERE token_hash = $1`,
                [tokenHash]
            );
        }

        res.clearCookie("shelvit_token", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
        });

        return res.status(200).json({
            message: "Logged out successfully",
        });
    } catch (err) {
        console.error("Error in logout:", err);
        return res.status(500).json({
            message: "Server error",
        });
    }
};

module.exports = { logout };
