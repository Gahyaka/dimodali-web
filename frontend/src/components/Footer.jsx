import { Link } from "react-router-dom";
import { Clock, ExternalLink, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-auto bg-footer text-footer-text">
      <div className="mx-auto max-w-[1288px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="min-w-0 space-y-3 md:col-span-6">
            <h3 className="text-xl font-bold text-white">DimoDali</h3>
            <p className="max-w-md text-sm leading-relaxed text-footer-text/90">
              Roti, snack, dan snack box buatan rumahan untuk kebutuhan harian,
              rapat, pengajian, arisan, hingga hantaran spesial.
            </p>
            <div className="pt-2 space-y-1.5 text-xs text-footer-text/80">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-caramel mt-0.5" />
                <span>
                  Sidomulyo, Sendangrejo, Kec. Minggir, Kabupaten Sleman, DI
                  Yogyakarta
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-caramel" />
                <span>Setiap hari (Senin – Minggu) pukul 07.00 – 19.00 WIB</span>
              </p>
            </div>
          </div>

          <div className="min-w-0 space-y-3 md:col-span-3">
            <h4 className="text-sm font-semibold text-white">Navigasi</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-white transition-colors">
                  Katalog Menu
                </Link>
              </li>
              <li>
                <Link
                  to="/snack-box"
                  className="hover:text-white transition-colors"
                >
                  Custom Snack Box
                </Link>
              </li>
              <li>
                <Link
                  to="/rincian-pesanan"
                  className="hover:text-white transition-colors"
                >
                  Rincian Pesanan
                </Link>
              </li>
              <li>
                <Link
                  to="/chat-ai"
                  className="hover:text-white transition-colors"
                >
                  Chat AI
                </Link>
              </li>
            </ul>
          </div>

          <div className="min-w-0 space-y-3 md:col-span-3">
            <h4 className="text-sm font-semibold text-white">Kontak & Lokasi</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://maps.app.goo.gl/4z3buDS4FJ5o3escA"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5 text-caramel" />
                  Google Maps Toko
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/dimodalibakery/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-caramel" />
                  @dimodalibakery
                </a>
              </li>
              <li className="pt-2 text-xs text-footer-text/70">
                Pembayaran: Tunai, QRIS, Transfer Bank (DP PO)
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-xs text-footer-text/70">
          © 2026 Toko Roti DimoDali — Minggir, Sleman, Yogyakarta.
        </div>
      </div>
    </footer>
  );
}
