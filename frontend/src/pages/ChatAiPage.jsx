import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";

export default function ChatAiPage() {
  return (
    <div className="min-h-[65vh] bg-cream">
      <section className="mx-auto max-w-[1288px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-2xl border border-border-warm bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-soft text-brown">
            <MessageCircle className="h-6 w-6" />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-caramel-deep">
            DIMODALI ASSISTANT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-espresso">
            Halaman Chat AI (Dalam Integrasi)
          </h1>
          <p className="mt-2 text-sm text-muted">
            Komponen asisten rekomendasi menu AI sedang diintegrasikan bersama
            microservice FastAPI oleh rekan tim. Sementara itu, kamu bisa
            langsung menjelajahi katalog atau meracik paket snack box.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/menu"
              className="rounded-xl bg-brown px-5 py-2.5 text-xs font-semibold text-white hover:bg-brown-dark"
            >
              Ke Katalog Menu
            </Link>
            <Link
              to="/snack-box"
              className="rounded-xl border border-brown bg-white px-5 py-2.5 text-xs font-semibold text-brown hover:bg-cream-soft"
            >
              Ke Custom Snack Box
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
