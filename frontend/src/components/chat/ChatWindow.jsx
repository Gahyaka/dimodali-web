import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import mascot from "../../assets/ai-mascot.png";
import MessageBubble from "./MessageBubble";

const WELCOME_HIGHLIGHTS = [
  "Rekomendasi roti, kue, & menu favorit dari katalog resmi",
  "Estimasi paket Snack Box sesuai budget & jumlah box",
  "Aturan Pre-Order (PO), DP, & daya simpan produk",
  "Jam buka, lokasi toko, & metode pembayaran",
];

export default function ChatWindow({
  messages,
  isSending,
  onSend,
  onClear,
  quickPrompts = [],
}) {
  const [draft, setDraft] = useState("");
  const bodyRef = useRef(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!draft.trim() || isSending) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <section
      aria-label="Percakapan dengan DimoDali AI"
      className="flex h-[540px] flex-col overflow-hidden rounded-3xl border border-border-warm bg-white shadow-xs sm:h-[600px]"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 border-b border-border-warm bg-[#FFFDF9] px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border-warm bg-[#FFE7D6] p-1">
            <img
              src={mascot}
              alt="Avatar DimoDali AI"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h2 className="font-sans text-sm font-bold text-espresso sm:text-base">
              Percakapan dengan DimoDali AI
            </h2>
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="h-2 w-2 rounded-full bg-[#2E6F47]" />
              <span>Berbasis Katalog Produk Resmi • Siap Membantu</span>
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            disabled={isSending}
            title="Mulai percakapan baru"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-warm bg-cream-soft px-3 py-1.5 text-[11px] font-semibold text-brown transition-colors hover:bg-cream-muted disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </header>

      {/* Body Messages */}
      <div
        ref={bodyRef}
        aria-live="polite"
        className="flex-1 space-y-3.5 overflow-y-auto bg-[#FFF8EE]/50 p-4 sm:p-6"
      >
        {/* Welcome Message Statis (0 Token LLM) */}
        <MessageBubble role="assistant">
          <div className="space-y-2 whitespace-normal">
            <p className="font-bold text-[#2B2219]">
              Halo! Selamat datang di Toko Roti DimoDali 👋
            </p>
            <p>
              Saya asisten virtual DimoDali yang siap membantu menjawab
              pertanyaanmu seputar:
            </p>
            <ul className="list-disc space-y-1 pl-4 text-espresso/90">
              {WELCOME_HIGHLIGHTS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pt-0.5 text-muted">
              Pilih salah satu contoh pertanyaan di bawah ini atau ketik
              langsung pertanyaanmu ya!
            </p>
          </div>
        </MessageBubble>

        {/* Pilihan Contoh Pertanyaan di Awal Chat (Desktop & Mobile) */}
        {messages.length === 0 && quickPrompts.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8A4B22]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pilihan Contoh Pertanyaan</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {quickPrompts.map((item) => {
                const isObject = typeof item === "object" && item !== null;
                const key = isObject ? item.id || item.question : item;
                const category = isObject ? item.category : null;
                const question = isObject ? item.question : item;

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isSending}
                    onClick={() => onSend(question)}
                    className="group flex flex-col justify-between rounded-2xl border border-border-warm bg-white px-3.5 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-brown/50 hover:bg-[#FFFDF9] hover:shadow-xs disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      {category ? (
                        <span className="inline-flex rounded-full bg-[#FFE7D6] px-2 py-0.5 text-[10px] font-bold text-[#8A4B22]">
                          {category}
                        </span>
                      ) : (
                        <span />
                      )}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brown" />
                    </div>
                    <p className="mt-1.5 text-xs font-medium leading-snug text-espresso">
                      {question}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Riwayat Pesan Dinamis */}
        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            role={m.role}
            action={m.action}
            sources={m.sources}
            detectedIntent={m.detectedIntent}
            isFallback={m.isFallback}
          >
            {m.content}
          </MessageBubble>
        ))}

        {/* Indikator Loading / Sedang Mengetik */}
        {isSending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-border-warm bg-white px-4 py-3 text-xs font-medium text-muted shadow-2xs">
              <Loader2 className="h-4 w-4 animate-spin text-caramel-deep" />
              <span>DimoDali AI sedang menyiapkan jawaban...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border-warm bg-white p-3 sm:p-4"
      >
        <div className="flex items-center gap-2 rounded-2xl border border-border-warm bg-[#FFF8EE] px-3.5 py-2 focus-within:border-brown">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            disabled={isSending}
            placeholder="Tulis pertanyaan tentang menu, harga, masa simpan, atau snack box..."
            aria-label="Tulis pesan untuk DimoDali AI"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-espresso placeholder:text-muted/75 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            aria-label="Kirim pesan"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#5A3A25] px-4 text-xs font-semibold text-white transition-colors hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Kirim</span>
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </section>
  );
}
