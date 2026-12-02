import { useCallback, useEffect, useState } from "react";
import { resetChatSessionId, sendChatMessage } from "../services/chatService";

const STORAGE_KEY = "dimodali_chat_messages_v2";
const makeId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function loadSavedMessages() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function useChatSession() {
  const [messages, setMessages] = useState(loadSavedMessages);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Abaikan jika sessionStorage penuh / diblokir browser
    }
  }, [messages]);

  const send = useCallback(
    async (rawText) => {
      const message = String(rawText || "")
        .trim()
        .slice(0, 1000);
      if (!message || isSending) return;

      // Jangan sertakan balasan fallback_error ke dalam konteks riwayat LLM
      const history = messages
        .filter((m) => !m.isFallback && typeof m.content === "string")
        .slice(-10)
        .map(({ role, content }) => ({ role, content }));

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "user",
          content: message,
          createdAt: new Date().toISOString(),
        },
      ]);

      setIsSending(true);
      const reply = await sendChatMessage(message, history);
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          ...reply,
          createdAt: new Date().toISOString(),
        },
      ]);
      setIsSending(false);
    },
    [isSending, messages],
  );

  const clearConversation = useCallback(() => {
    resetChatSessionId();
    setMessages([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    messages,
    isSending,
    send,
    clearConversation,
  };
}
