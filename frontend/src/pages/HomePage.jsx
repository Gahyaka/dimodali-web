import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle, Package, ShoppingBag } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-[70vh] bg-cream">
      <section className="mx-auto max-w-[1288px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-caramel-deep">
            TOKO ROTI DIMODALI • MINGGIR, SLEMAN
          </p>
          <h1 className="mt-2 text-4xl font-bold leading-tight tracking-tight text-espresso sm:text-5xl">
            Roti hangat, snack box, dan rasa yang selalu diingat.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Temukan aneka roti manis, bolen pisang, pizza, karipap, hingga paket
            Custom Snack Box DimoDali, lalu pesan langsung melalui WhatsApp.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-xl bg-brown px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brown-dark"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Lihat Katalog Menu</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/snack-box"
              className="inline-flex items-center gap-2 rounded-xl border border-brown bg-white px-6 py-3 text-sm font-semibold text-brown transition-colors hover:bg-cream-soft"
            >
              <Package className="h-4 w-4" />
              <span>Racik Custom Snack Box</span>
            </Link>
            <Link
              to="/chat-ai"
              className="inline-flex items-center gap-2 rounded-xl border border-border-warm bg-cream-soft px-5 py-3 text-sm font-semibold text-brown transition-colors hover:bg-cream-muted"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Tanya Chat AI</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
