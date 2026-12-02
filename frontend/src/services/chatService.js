import { waLink } from "../config/store";
import { postChatMessage } from "./api";

const SESSION_KEY = "dimodali_chat_session_id";

const FALLBACK_REPLY =
  "Mohon maaf Kak, asisten AI DimoDali saat ini sedang sibuk atau belum terhubung ke server. " +
  "Untuk info katalog produk, harga, atau pemesanan paket Snack Box, silakan langsung hubungi Admin kami lewat WhatsApp ya!";

export function getChatSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `guest_${Date.now()}`;
  }
}

export function resetChatSessionId() {
  try {
    const nextId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SESSION_KEY, nextId);
    return nextId;
  } catch {
    return `guest_${Date.now()}`;
  }
}

// Normalisasi link wa_redirect & ganti contoh nomor placeholder di dokumen kontrak dengan nomor toko
function normalizeAction(action, userMessage) {
  if (action?.type !== "wa_redirect") return null;
  const rawUrl = String(action.url || "");
  const isValid = rawUrl.startsWith("https://") && !rawUrl.includes("XXX");
  return {
    type: "wa_redirect",
    url: isValid
      ? rawUrl
      : waLink(
          userMessage
            ? `Halo Admin DimoDali, saya ingin bertanya: ${userMessage}`
            : undefined,
        ),
  };
}

/**
 * Mengirim pesan ke Backend Express POST /api/v1/chat via Axios.
 * Tidak pernah melempar exception ke UI — selalu mengembalikan objek balasan terstruktur.
 */
export async function sendChatMessage(message, history = []) {
  try {
    const data = await postChatMessage({
      session_id: getChatSessionId(),
      message,
      history,
    });

    if (typeof data?.reply !== "string" || !data.reply.trim()) {
      throw new Error("Respons /api/v1/chat tidak memuat data.reply");
    }

    return {
      content: data.reply,
      detectedIntent: data.detected_intent || "general",
      confidence: typeof data.confidence === "number" ? data.confidence : 1,
      sources: Array.isArray(data.sources) ? data.sources : [],
      action: normalizeAction(data.action, message),
      isFallback: data.detected_intent === "fallback_error",
    };
  } catch (error) {
    console.warn("[DimoDali Chat] Menggunakan mode fallback:", error.message);
    return {
      content: FALLBACK_REPLY,
      detectedIntent: "fallback_error",
      confidence: 0,
      sources: [],
      action: {
        type: "wa_redirect",
        url: waLink(`Halo Admin DimoDali, saya ingin bertanya: ${message}`),
      },
      isFallback: true,
    };
  }
}
