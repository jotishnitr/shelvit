const crypto = require("crypto");
const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

async function handleLogin(req, res, requiredRole = null) {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password, role
             FROM users
             WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        if (requiredRole && user.role !== requiredRole) {
            return res.status(403).json({
                message:
                    "This account is not registered as a Store Partner. Please use the shopper login or register a Store Partner account.",
            });
        }

        const token = jwt.sign(
            { role: user.role },
            process.env.JWT_SECRET,
            {
                subject: String(user.id),
                algorithm: "HS256",
                expiresIn: "7d",
            }
        );

        // Save hashed token in DB `sessions` table for true server-side logout
        const tokenHash = hashToken(token);
        await pool.query(
            `INSERT INTO sessions (user_id, token_hash, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
            [user.id, tokenHash]
        );

        // Store token in an HttpOnly cookie (JavaScript cannot read/tamper with it)
        res.cookie("shelvit_token", token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        return res.status(200).json({
            message: "Login successful",
            token, // kept for Postman testing
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        console.error("Error in login:", err);

        return res.status(500).json({
            message: "Server error",
        });
    }
}

const login = (req, res) => handleLogin(req, res);

const partnerLogin = (req, res) => handleLogin(req, res, "partner");

module.exports = { login, partnerLogin };
