const express = require("express");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { aiServiceClient, checkAiHealth } = require("../services/aiClient");
const { getProductMap } = require("../services/catalogService");
const { sendSuccess, sendError } = require("../utils/response");

const router = express.Router();

const historyItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

const chatRequestSchema = z.object({
  session_id: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .default(() => `guest_${Date.now()}`),
  message: z
    .string()
    .trim()
    .min(1, "Parameter message wajib disertakan.")
    .max(1000, "Pesan maksimal 1.000 karakter."),
  history: z.array(historyItemSchema).max(20).optional().default([]),
});

function getAdminWhatsappNumber() {
  const digits = (
    process.env.ADMIN_WHATSAPP_NUMBER || "6285235234052"
  ).replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

function buildWaRedirectUrl(
  customText = "Halo Admin Toko Roti DimoDali, saya ingin bertanya mengenai menu dan pemesanan.",
) {
  const waNumber = getAdminWhatsappNumber();
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(customText)}`;
}

function normalizeAction(action) {
  if (!action || action.type !== "wa_redirect") {
    return null;
  }
  const rawUrl = String(action.url || "");
  const waNumber = getAdminWhatsappNumber();
  if (rawUrl.startsWith("https://wa.me/") && !rawUrl.includes("XXX")) {
    return {
      type: "wa_redirect",
      url: rawUrl.replace(
        /^https:\/\/wa\.me\/[^?]+/,
        `https://wa.me/${waNumber}`,
      ),
    };
  }
  return {
    type: "wa_redirect",
    url: buildWaRedirectUrl(),
  };
}

function enrichSources(rawSources) {
  if (!Array.isArray(rawSources) || rawSources.length === 0) {
    return [];
  }

  let productMap;
  try {
    productMap = getProductMap();
  } catch {
    return [];
  }

  // Saring hanya dokumen yang benar-benar merupakan produk resmi katalog (punya harga > 0),
  // sehingga dokumen aturan/profil toko dari RAG tidak tampil sebagai kartu produk Rp0.
  return rawSources.reduce((acc, src) => {
    const matched = src?.item_id ? productMap.get(src.item_id) : null;
    if (!matched) return acc;

    const hasValidPrice =
      Number(matched.price_per_unit || 0) > 0 ||
      Number(matched.price_per_box || 0) > 0;
    if (!hasValidPrice) return acc;

    acc.push({
      ...src,
      item_id: matched.item_id,
      name: matched.name,
      category: matched.category,
      unit_label: matched.unit_label || "pcs",
      price_per_unit: matched.price_per_unit,
      price_per_box: matched.price_per_box,
      box_quantity: matched.box_quantity || 1,
      shelf_life: matched.shelf_life || src.shelf_life || "",
      po_days: matched.po_days || 1,
      min_order_po: matched.min_order_po || 1,
      is_snackbox_eligible: Boolean(matched.is_snackbox_eligible),
      is_best_seller: Boolean(matched.is_best_seller),
      image_url: matched.image_url || "",
      fallback_image_url: matched.fallback_image_url || "",
    });
    return acc;
  }, []);
}

async function persistChatLogSafe({
  sessionId,
  userMessage,
  botReply,
  detectedIntent,
  confidence,
  isFallback,
}) {
  if (!prisma.chatLog) return;
  try {
    await prisma.chatLog.create({
      data: {
        session_id: sessionId,
        user_message: userMessage,
        bot_reply: botReply,
        detected_intent: detectedIntent || "unknown",
        confidence: Number(confidence) || 0,
        is_fallback: Boolean(isFallback),
      },
    });
  } catch (err) {
    // Non-blocking: kegagalan log DB tidak boleh menghentikan respons chat ke pelanggan
    console.warn("[ChatLog Persist Skipped]:", err.message);
  }
}

// GET /api/v1/chat/health — cek status microservice FastAPI dari sisi backend
router.get("/health", async (req, res) => {
  try {
    const upstream = await checkAiHealth();
    return sendSuccess(res, 200, "AI Microservice reachable", upstream?.data || upstream);
  } catch (error) {
    return sendSuccess(res, 200, "AI Microservice currently unreachable (fallback mode ready)", {
      status: "DEGRADED",
      fallback_ready: true,
      reason: error.message,
    });
  }
});

// POST /api/v1/chat
router.post("/", async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Parameter pesan chat tidak valid.",
      parsed.error.flatten(),
    );
  }

  const { session_id: sessionId, message, history } = parsed.data;

  try {
    const aiResponse = await aiServiceClient.post("/chat", {
      session_id: sessionId,
      message,
      history,
    });

    const aiPayload = aiResponse?.data?.data || aiResponse?.data || {};
    if (typeof aiPayload.reply !== "string" || !aiPayload.reply.trim()) {
      throw new Error("Respons microservice AI tidak memuat field reply.");
    }

    const responseData = {
      reply: aiPayload.reply,
      detected_intent: aiPayload.detected_intent || "general",
      confidence:
        typeof aiPayload.confidence === "number" ? aiPayload.confidence : 1.0,
      sources: enrichSources(aiPayload.sources),
      action: normalizeAction(aiPayload.action),
    };

    persistChatLogSafe({
      sessionId,
      userMessage: message,
      botReply: responseData.reply,
      detectedIntent: responseData.detected_intent,
      confidence: responseData.confidence,
      isFallback: false,
    });

    return sendSuccess(
      res,
      200,
      "Chat response generated successfully",
      responseData,
    );
  } catch (error) {
    const status = error.response?.status;
    if (status === 429) {
      console.error("[AI Microservice 429]: Gemini API Rate Limit / Quota Exceeded");
    } else {
      console.error(
        `[AI Microservice Error ${status || error.code || "Network/Timeout"}]:`,
        error.response?.data || error.message,
      );
    }

    const fallbackMessage =
      "Mohon maaf Kak, asisten AI DimoDali saat ini sedang sibuk atau dalam pemeliharaan berkala. " +
      "Untuk bantuan cepat seputar katalog produk, ketersediaan roti, atau konsultasi paket Snack Box (mulai Rp10.000/box), " +
      "silakan langsung hubungi Admin WhatsApp Toko Roti DimoDali melalui tombol di bawah ya!";

    const fallbackData = {
      reply: fallbackMessage,
      detected_intent: "fallback_error",
      confidence: 0.0,
      sources: [],
      action: {
        type: "wa_redirect",
        url: buildWaRedirectUrl(
          `Halo Admin DimoDali, saya ingin bertanya: ${message}`,
        ),
      },
    };

    persistChatLogSafe({
      sessionId,
      userMessage: message,
      botReply: fallbackMessage,
      detectedIntent: "fallback_error",
      confidence: 0.0,
      isFallback: true,
    });

    // Graceful degradation: tetap kembalikan HTTP 200 tanpa membuat web crash
    return sendSuccess(
      res,
      200,
      "Fallback response served gracefully",
      fallbackData,
    );
  }
});

module.exports = router;
