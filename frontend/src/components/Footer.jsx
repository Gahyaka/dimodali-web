import { Link } from "react-router-dom";
import { STORE, waLink } from "../config/store";

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#382720] text-[#DBCCBF]">
      <div className="mx-auto max-w-[1312px] px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Kolom 1: Brand Lockup */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <img
                src={STORE.logoUrl}
                alt="Logo Toko Roti DimoDali"
                className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover"
              />
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  {STORE.name}
                </h3>
                <p className="text-xs text-[#C7B3A3]">
                  Est. {STORE.estYear} • Minggir, Sleman, Yogyakarta
                </p>
              </div>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[#D4C3B4]">
              Aneka roti manis, mille crepes, pizza homemade, cake hantaran, dan
              paket snack box mulai Rp10.000/box. Dipanggang hangat setiap hari.
            </p>
          </div>

          {/* Kolom 2: Navigasi */}
          <div className="min-w-0 space-y-3 lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigasi
            </h4>
            <ul className="space-y-2 text-xs text-[#D4C3B4]">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  Beranda
                </Link>
              </li>
              <li>
                <a
                  href="/#produk-unggulan"
                  className="transition-colors hover:text-white"
                >
                  Produk Unggulan
                </a>
              </li>
              <li>
                <a
                  href="/#tentang"
                  className="transition-colors hover:text-white"
                >
                  Tentang Kami
                </a>
              </li>
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Katalog Produk
                </Link>
              </li>
              <li>
                <Link
                  to="/snack-box"
                  className="transition-colors hover:text-white"
                >
                  Paket Snack Box
                </Link>
              </li>
              <li>
                <Link
                  to="/chat-ai"
                  className="transition-colors hover:text-white"
                >
                  DimoDali AI
                </Link>
              </li>
              <li>
                <a
                  href="/#lokasi"
                  className="transition-colors hover:text-white"
                >
                  Lokasi Toko
                </a>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Kategori Menu */}
          <div className="min-w-0 space-y-3 lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Kategori Menu
            </h4>
            <ul className="space-y-2 text-xs text-[#D4C3B4]">
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Kue &amp; Dessert (12)
                </Link>
              </li>
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Roti Manis &amp; Pastry (18)
                </Link>
              </li>
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Roti Tawar (3)
                </Link>
              </li>
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Pizza &amp; Savory
                </Link>
              </li>
              <li>
                <Link to="/menu" className="transition-colors hover:text-white">
                  Gorengan &amp; Basah
                </Link>
              </li>
              <li>
                <Link
                  to="/snack-box"
                  className="transition-colors hover:text-white"
                >
                  Paket Snack Box
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Kontak & Pesan */}
          <div className="min-w-0 space-y-3 lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Kontak &amp; Pesan
            </h4>
            <ul className="space-y-2 text-xs text-[#D4C3B4]">
              <li>
                <a
                  href={waLink()}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-white"
                >
                  WA: {STORE.displayWa}
                </a>
              </li>
              <li>
                <a
                  href={STORE.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-white"
                >
                  IG: {STORE.instagramHandle}
                </a>
              </li>
              <li>Buka: {STORE.operatingHours}</li>
              <li>Sidomulyo, Sendangrejo</li>
              <li>Minggir, Sleman, DIY</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#B8A393] sm:flex-row sm:items-center">
          <p>© 2026 Toko Roti DimoDali. Seluruh hak cipta dilindungi.</p>
          <p>Pembayaran: Tunai • QRIS • Transfer Bank</p>
        </div>
      </div>
    </footer>
  );
}
