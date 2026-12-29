const express = require("express");
const router = express.Router();
const { register } = require("../controllers/registerController");
const { login, partnerLogin } = require("../controllers/loginController");
const { logout } = require("../controllers/logoutController");
const authenticateToken = require("../middlewares/authMiddleware");

// POST /api/auth/register -> register a new shopper or store partner (public)
router.post("/register", register);

// POST /api/auth/login -> general login and receive a 7d JWT token (public)
router.post("/login", login);

// POST /api/auth/partner/login -> store partner login only (public)
router.post("/partner/login", partnerLogin);

// POST /api/auth/logout -> confirm logout (client clears stored JWT)
router.post("/logout", logout);

// GET /api/auth/me -> verify token and get current user (protected)
router.get("/me", authenticateToken, (req, res) => {
    res.status(200).json({ user: req.user });
});

module.exports = router;
