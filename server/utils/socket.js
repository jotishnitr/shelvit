const { WebSocketServer } = require("ws");

let wss;

const clients = new Map();

function initWebSocket(server) {
    wss = new WebSocketServer({ server });

    wss.on("connection", (ws, req) => {
        let role = null;
        let id = null;

        try {
            const url = new URL(req.url || "/", "http://localhost");
            role = url.searchParams.get("role");
            id = url.searchParams.get("id");
        } catch {
            ws.close(1008, "Invalid connection URL");
            return;
        }

        if (!role || !id || !["user", "store"].includes(role)) {
            ws.close(1008, "Invalid role or ID");
            return;
        }

        const key = `${role}:${id}`;
        if (!clients.has(key)) {
            clients.set(key, new Set());
        }
        clients.get(key).add(ws);

        ws.on("error", () => {
            // Prevent unhandled socket errors from crashing the server
        });

        ws.on("close", () => {
            const clientSet = clients.get(key);
            if (clientSet) {
                clientSet.delete(ws);
                if (clientSet.size === 0) {
                    clients.delete(key);
                }
            }
        });
    });

    return wss;
}

function sendToTarget(role, id, data) {
    if (!id) return;
    const clientSet = clients.get(`${role}:${id}`);
    if (!clientSet) return;

    const payload = JSON.stringify(data);
    clientSet.forEach((ws) => {
        if (ws.readyState === 1) {
            ws.send(payload);
        }
    });
}

const sendToUser = (userId, data) => sendToTarget("user", userId, data);
const sendToStore = (storeId, data) => sendToTarget("store", storeId, data);

// Broadcast inventory updates to all connected shoppers
function broadcastToUsers(data) {
    const payload = JSON.stringify(data);
    clients.forEach((clientSet, key) => {
        if (key.startsWith("user:")) {
            clientSet.forEach((ws) => {
                if (ws.readyState === 1) {
                    ws.send(payload);
                }
            });
        }
    });
}

module.exports = {
    initWebSocket,
    sendToUser,
    sendToStore,
    broadcastToUsers,
};
