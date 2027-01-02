const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const pool = require("./config/db");
const bookingsRoutes = require("./routes/bookingsRoutes");
const deleteBookingRoutes = require("./routes/deleteBookingRoutes");
const getSearchedProductsRoutes = require("./routes/getSearchedProducts");
const storesRoutes = require("./routes/storesRoutes");
const userLocationRoutes = require("./routes/userLocationRoutes");
const authRoutes = require("./routes/authRoutes");
const radarRoutes = require("./routes/radarRoutes");
const savedStoresRoutes = require("./routes/savedStoresRoutes");
const createBookingsRoutes = require("./routes/createBookingsRoutes");
const bookingRequestsRoutes = require("./routes/bookingRequestsRoutes");
const partnerRoutes = require("./routes/partnerRoutes");
const livePickupsRoutes = require("./routes/livePickupsRoutes");
const localDemandRadarRoutes = require("./routes/localDemandRadarRoutes");
const stockAlertsRoutes = require("./routes/stockAlertsRoutes");
const inventoryStatsRoutes = require("./routes/inventoryStatsRoutes");
const addInventoryProductRoutes = require("./routes/addInventoryProductRoutes");
const stockSettingsRoutes = require("./routes/stockSettingsRoutes");
const pickupStatsRoutes = require("./routes/pickupStatsRoutes");
const partnerBookingsRoutes = require("./routes/partnerBookingsRoutes");
const notificationsRoutes = require("./routes/notificationsRoutes");
const chatRoutes = require("./routes/chatRoutes");
const { wakeupServer, startKeepAlive } = require("./controllers/wakeupController");
const { startExpireBookingsJob } = require("./utils/expireBookingJob");
const { createServer } = require("http");
const { initWebSocket } = require("./utils/socket.js");
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const server = createServer(app);

// Initialize WebSocket server once
initWebSocket(server);

async function testDB() {
    try {
        const result = await pool.query("SELECT NOW()");
        console.log("Database connected at:", result.rows[0].now);
    } catch (error) {
        console.error("Database connection error:", error.message);
    }
}

testDB();

// Middleware
app.use(
    cors({
        origin: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "https://shelvit.vercel.app",
        ],
        credentials: true,
    })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes

app.use("/api/bookings", bookingsRoutes);
app.use("/api/bookings", deleteBookingRoutes);
app.use("/api/create-booking", createBookingsRoutes);
app.use("/api/booking-requests", bookingRequestsRoutes);
app.use("/api/stores", storesRoutes);
app.use("/api/users", userLocationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/radar", radarRoutes);
app.use("/api/saved-stores", savedStoresRoutes);
app.use("/api/partner/live-pickups", livePickupsRoutes);
app.use("/api/partner/demand-radar", localDemandRadarRoutes);
app.use("/api/partner/stock-alerts", stockAlertsRoutes);
app.use("/api/partner/inventory-stats", inventoryStatsRoutes);
app.use("/api/partner/inventory", addInventoryProductRoutes);
app.use("/api/partner/stock-settings", stockSettingsRoutes);
app.use("/api/partner/pickup-stats", pickupStatsRoutes);
app.use("/api/partner/bookings", partnerBookingsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/partner", partnerRoutes);
app.use("/api", getSearchedProductsRoutes);

// Base routes
app.get("/", (req, res) => {
    res.send("Shelvit API Server is running");
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "Server is healthy",
        timestamp: new Date().toISOString(),
    });
});

app.get("/api/wakeup", wakeupServer);

server.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    startKeepAlive();
    startExpireBookingsJob();
});
