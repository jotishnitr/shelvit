const pool = require("../config/db");
const bcrypt = require("bcrypt");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body || {};

        const normalizedRole =
            role === "partner" || role === "shopper" ? role : "shopper";

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Name, email, and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please provide a valid email address",
            });
        }

        if (password.length < 12) {
            return res.status(400).json({
                message: "Password must be at least 12 characters long",
            });
        }

        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role`,
            [name.trim(), normalizedEmail, hashedPassword, normalizedRole]
        );

        return res.status(201).json({
            message: "User registered successfully",
            user: result.rows[0],
        });
    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({
                message: "Email already registered",
            });
        }

        console.error("Error in register:", err);

        return res.status(500).json({
            message: "Server error",
        });
    }
};

module.exports = { register };
