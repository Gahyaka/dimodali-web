const axios = require("axios");

const AI_SERVICE_BASE_URL =
  process.env.AI_SERVICE_BASE_URL || "http://localhost:8000/api/v1";
const AI_SERVICE_TIMEOUT_MS =
  Number(process.env.AI_SERVICE_TIMEOUT_MS) || 30000;
const AI_SENTIMENT_TIMEOUT_MS =
  Number(process.env.AI_SENTIMENT_TIMEOUT_MS) || 30000;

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

/**
 * Klasifikasi sentimen ulasan pelanggan sesuai API Contract Section 4.4:
 * POST /sentiment/classify -> { sentiment: "positif" | "negatif", confidence, probabilities }
 * Mengembalikan null secara aman jika AE belum siap (503 / timeout / offline).
 */
async function classifyReviewSentiment(text) {
  if (process.env.ENABLE_AI_SENTIMENT === "false") {
    return null;
  }

  try {
    const response = await aiServiceClient.post(
      "/sentiment/classify",
      { text },
      { timeout: AI_SENTIMENT_TIMEOUT_MS },
    );

    const payload = response?.data?.data || response?.data || null;
    if (!payload) return null;

    const normalized = String(payload.sentiment || "")
      .trim()
      .toLowerCase();

    if (normalized !== "positif" && normalized !== "negatif") {
      return null;
    }

    return {
      sentiment: normalized,
      confidence:
        typeof payload.confidence === "number" ? payload.confidence : null,
      probabilities:
        payload.probabilities && typeof payload.probabilities === "object"
          ? payload.probabilities
          : null,
    };
  } catch (err) {
    const status = err?.response?.status;
    const errCode = err?.response?.data?.error?.code;
    console.warn(
      `[Sentiment Fallback ${status || errCode || err.code || "Error"}]:`,
      err?.response?.data?.error?.message || err.message,
    );
    return null;
  }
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
  classifyReviewSentiment,
  startAiKeepAlive,
};
