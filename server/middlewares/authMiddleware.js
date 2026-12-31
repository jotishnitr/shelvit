const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function getTokenFromCookie(cookieHeader, name) {
    if (!cookieHeader) return null;
    const parts = cookieHeader.split(";");
    for (const part of parts) {
        const [k, ...rest] = part.trim().split("=");
        if (k === name) {
            return decodeURIComponent(rest.join("="));
        }
    }
    return null;
}

function extractToken(req) {
    const cookieToken = getTokenFromCookie(req.headers.cookie, "shelvit_token");
    if (cookieToken) return cookieToken;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.split(" ")[1];
    }
    return null;
}

const authenticateToken = async (req, res, next) => {
    try {
        const token = extractToken(req);
        if (!token) {
            return res.status(401).json({
                message: "Access denied. Please sign in.",
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        });

        // Verify the token still exists as an active session in the database
        const tokenHash = hashToken(token);
        const sessionRes = await pool.query(
            `SELECT id FROM sessions
             WHERE token_hash = $1 AND expires_at > NOW()`,
            [tokenHash]
        );

        if (sessionRes.rows.length === 0) {
            return res.status(401).json({
                message: "Session expired or logged out. Please sign in again.",
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, role, city, address, search_radius_km
             FROM users
             WHERE id = $1`,
            [decoded.sub]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "User not found",
            });
        }

        req.user = result.rows[0];
        req.tokenHash = tokenHash;
        next();
    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                message: "Invalid or expired token",
            });
        }

        console.error("Error in authenticateToken:", error);

        return res.status(500).json({
            message: "Authentication failed",
        });
    }
};

authenticateToken.extractToken = extractToken;

module.exports = authenticateToken;
