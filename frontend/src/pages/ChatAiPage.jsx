import { Link } from "react-router-dom";
import { MessageCircle, Package, ShoppingBag, Sparkles } from "lucide-react";
import ChatWindow from "../components/chat/ChatWindow";
import { waLink } from "../config/store";
import useChatSession from "../hooks/useChatSession";

const QUICK_PROMPTS = [
  {
    id: "snack-box",
    category: "Snack Box",
    question: "Rekomendasi snack box 40 orang budget Rp10.000",
  },
  {
    id: "hantaran",
    category: "Hantaran",
    question: "Apa saja menu best seller untuk hantaran?",
  },
  {
    id: "po-dp",
    category: "Aturan PO & DP",
    question: "Kapan batas waktu PO dan aturan DP?",
  },
  {
    id: "menu-harian",
    category: "Menu Harian",
    question: "Menu roti favorit untuk bekal sekolah anak?",
  },
  {
    id: "info-toko",
    category: "Info Toko",
    question: "Jam buka, lokasi toko, dan metode pembayaran apa saja?",
  },
  {
    id: "daya-simpan",
    category: "Daya Simpan",
    question: "Berapa lama daya simpan roti dan mille crepes?",
  },
];

export default function ChatAiPage() {
  const { messages, isSending, send, clearConversation } = useChatSession();

  return (
    <div className="bg-[#FFF8EE] py-8 sm:py-12">
      <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Panel Kiri: Intro & Pintasan (Desktop & Ringkasan Mobile) */}
          <aside className="rounded-3xl border border-border-warm bg-white p-5 shadow-2xs sm:p-6 lg:col-span-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE7D6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8A4B22]">
              <Sparkles className="h-3 w-3" />
              <span>ASISTEN VIRTUAL DIMODALI</span>
            </span>

            <h1 className="mt-3 text-2xl font-bold text-[#2B2219] sm:text-[28px]">
              Tanya DimoDali AI
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
              Bantu rekomendasikan menu dari katalog produk resmi, hitung estimasi
              snack box sesuai budget, cek daya simpan roti, dan aturan
              Pre-Order secara instan.
            </p>

            {/* Panduan saat awal chat / Daftar Pertanyaan Cepat saat percakapan berlangsung (Desktop) */}
            {messages.length === 0 ? (
              <div className="mt-5 hidden rounded-2xl border border-border-warm/80 bg-[#FFF8EE] p-4 lg:block">
                <p className="text-xs font-bold text-espresso">
                  Tips Memulai Percakapan
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Klik salah satu pilihan contoh pertanyaan di jendela chat,
                  atau tulis langsung kebutuhanmu (misalnya jumlah orang, budget
                  per box, atau jenis acara).
                </p>
              </div>
            ) : (
              <div className="mt-5 hidden lg:block">
                <p className="text-xs font-bold text-espresso">
                  Pertanyaan Cepat Lainnya:
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isSending}
                      onClick={() => send(item.question)}
                      className="rounded-xl border border-border-warm bg-[#FFF8EE] px-3.5 py-2.5 text-left text-xs font-medium leading-snug text-brown transition-all hover:border-brown/50 hover:bg-[#F7EBDB] disabled:opacity-50"
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-[#8A4B22]">
                        {item.category}
                      </span>
                      <span className="mt-0.5 block">“{item.question}”</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pintasan Aksi Cepat */}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border-warm/80 pt-4">
              <Link
                to="/menu"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-warm bg-cream-soft px-3 py-2 text-xs font-semibold text-brown transition-colors hover:bg-[#F7EBDB]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Katalog Produk</span>
              </Link>
              <Link
                to="/snack-box"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-warm bg-cream-soft px-3 py-2 text-xs font-semibold text-brown transition-colors hover:bg-[#F7EBDB]"
              >
                <Package className="h-3.5 w-3.5" />
                <span>Simulator Box</span>
              </Link>
              <a
                href={waLink()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#507C5B]/30 bg-[#E3F2E8] px-3 py-2 text-xs font-semibold text-[#2E6F47] transition-colors hover:bg-[#D2EAD9]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat Admin WA</span>
              </a>
            </div>
          </aside>

          {/* Panel Kanan: Area Percakapan */}
          <div className="lg:col-span-8">
            <ChatWindow
              messages={messages}
              isSending={isSending}
              onSend={send}
              onClear={clearConversation}
              quickPrompts={QUICK_PROMPTS}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
