const pool = require("../config/db");

/**
 * GET /api/wakeup
 * Lightweight endpoint to wake up Render's free tier and keep the DB pool warm.
 */
const wakeupServer = async (req, res) => {
    let dbStatus = "connected";
    try {
        await pool.query("SELECT 1");
    } catch (err) {
        dbStatus = "error";
        console.error("Wakeup DB ping error:", err.message);
    }

    return res.status(200).json({
        status: "awake",
        service: "Shelvit API",
        db: dbStatus,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
    });
};

/**
 * Starts a periodic self-ping every 14 minutes in production so Render free tier
 * is less likely to spin down during idle windows.
 * Note: For 100% reliability, also ping /api/wakeup externally (e.g. UptimeRobot / cron-job.org).
 */
function startKeepAlive() {
    const baseUrl = process.env.RENDER_EXTERNAL_URL;
    if (process.env.NODE_ENV !== "production" || !baseUrl) return;

    const INTERVAL_MS = 14 * 60 * 1000; // 14 minutes
    setInterval(async () => {
        try {
            const res = await fetch(`${baseUrl}/api/wakeup`);
            console.log(`Keep-alive ping: ${res.status}`);
        } catch (err) {
            console.error("Keep-alive ping failed:", err.message);
        }
    }, INTERVAL_MS);
}

module.exports = { wakeupServer, startKeepAlive };
