const axios = require("axios");

const AI_SERVICE_BASE_URL =
  process.env.AI_SERVICE_BASE_URL || "http://localhost:8000/api/v1";
const AI_SERVICE_TIMEOUT_MS =
  Number(process.env.AI_SERVICE_TIMEOUT_MS) || 30000;

const aiServiceClient = axios.create({
  baseURL: AI_SERVICE_BASE_URL,
  timeout: AI_SERVICE_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
  },
});

aiServiceClient.interceptors.request.use((config) => {
  const apiKey = process.env.AI_SERVICE_API_KEY || "";
  if (apiKey) {
    config.headers["X-Internal-API-Key"] = apiKey;
  }
  return config;
});

async function checkAiHealth() {
  const response = await aiServiceClient.get("/health", { timeout: 10000 });
  return response.data;
}

let keepAliveTimer = null;

function startAiKeepAlive() {
  if (process.env.ENABLE_AI_KEEPALIVE !== "true" || keepAliveTimer) {
    return;
  }

  const intervalMinutes = Number(process.env.AI_KEEPALIVE_MINUTES) || 12;
  const intervalMs = Math.max(5, intervalMinutes) * 60 * 1000;

  keepAliveTimer = setInterval(async () => {
    try {
      await checkAiHealth();
      console.log("[AI Keep-Alive] FastAPI /health is warm and reachable.");
    } catch (err) {
      console.warn("[AI Keep-Alive] FastAPI /health ping failed:", err.message);
    }
  }, intervalMs);

  if (typeof keepAliveTimer.unref === "function") {
    keepAliveTimer.unref();
  }
}

module.exports = {
  aiServiceClient,
  checkAiHealth,
  startAiKeepAlive,
};
