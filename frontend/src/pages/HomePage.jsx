import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  CreditCard,
  MapPin,
  MessageCircle,
  Sparkles,
  Truck,
} from "lucide-react";
import ProductImage from "../components/ProductImage";
import TestimonialSection from "../components/TestimonialSection";
import { STORE, isStoreOpenWib, waLink } from "../config/store";
import { useCart } from "../context/useCart";
import { fetchProducts } from "../services/api";
import { formatRupiah, resolveProductPricing } from "../utils/orderUtils";

// Fallback data 4 produk unggulan sinkron dengan menu_catalog.json agar langsung tampil instan
const FEATURED_FALLBACK = [
  {
    item_id: "MIL-002",
    name: "Mille Crepes Coklat",
    category: "Kue dan Dessert",
    display_category: "Kue & Dessert",
    unit_label: "slice",
    price_per_unit: 19000,
    price_per_box: null,
    box_quantity: 1,
    po_days: 1,
    min_order_po: 1,
    is_snackbox_eligible: false,
    is_best_seller: true,
    badge_text: "★ Best Seller",
    badge_variant: "peach",
    image_url: "/images/menu/MIL-002.webp",
  },
  {
    item_id: "PIZ-025",
    name: "Pizza DimoDali (22 cm)",
    category: "Pizza dan Savory",
    display_category: "Pizza & Savory",
    unit_label: "loyang",
    price_per_unit: 30000,
    price_per_box: null,
    box_quantity: 1,
    po_days: 1,
    min_order_po: 1,
    is_snackbox_eligible: false,
    is_best_seller: true,
    badge_text: "★ Best Seller",
    badge_variant: "peach",
    image_url: "/images/menu/PIZ-025.webp",
  },
  {
    item_id: "MIL-006",
    name: "Mille Crepes Matcha",
    category: "Kue dan Dessert",
    display_category: "Kue & Dessert",
    unit_label: "slice",
    price_per_unit: 18000,
    price_per_box: null,
    box_quantity: 1,
    po_days: 1,
    min_order_po: 1,
    is_snackbox_eligible: false,
    is_best_seller: true,
    badge_text: "★ Best Seller",
    badge_variant: "peach",
    image_url: "/images/menu/MIL-006.webp",
  },
  {
    item_id: "DON-026",
    name: "Donat DimoDali (1 Lusin)",
    category: "Roti Manis dan Pastry",
    display_category: "Roti Manis & Pastry",
    unit_label: "pcs",
    price_per_unit: 3500,
    price_per_box: 42000,
    box_quantity: 12,
    po_days: 1,
    min_order_po: 1,
    is_snackbox_eligible: false,
    is_best_seller: true,
    badge_text: "Favorit Box",
    badge_variant: "mint",
    image_url: "/images/menu/DON-026.webp",
  },
];

const FEATURED_ORDER_IDS = ["MIL-002", "PIZ-025", "MIL-006", "DON-026"];

export default function HomePage() {
  const [catalogMap, setCatalogMap] = useState(new Map());
  const { addSingleItem } = useCart();
  const location = useLocation();
  const openNow = useMemo(() => isStoreOpenWib(), []);

  useEffect(() => {
    let active = true;
    fetchProducts({ available_only: "true" })
      .then((data) => {
        if (!active || !Array.isArray(data?.products)) return;
        setCatalogMap(new Map(data.products.map((p) => [p.item_id, p])));
      })
      .catch(() => {
        // Gunakan fallback katalog lokal jika backend belum dijalankan
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 80);
      }
    }
  }, [location.hash]);

  const featuredProducts = useMemo(() => {
    return FEATURED_ORDER_IDS.map((id, idx) => {
      const fallback = FEATURED_FALLBACK[idx];
      const live = catalogMap.get(id);
      if (!live) return fallback;
      return {
        ...fallback,
        ...live,
        name:
          id === "PIZ-025" ? "Pizza DimoDali (22 cm)" : live.name || fallback.name,
        image_url: live.image_url || fallback.image_url,
      };
    });
  }, [catalogMap]);

  return (
    <div className="bg-[#FFF8EE] text-espresso">
      {/* 01 — HERO SECTION */}
      <section className="mx-auto max-w-[1312px] px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFE7D6] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8A4B22]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8A4B22]" />
              <span>FRESH FROM THE OVEN • MINGGIR, SLEMAN</span>
            </span>

            <h1 className="mt-4 text-3xl font-bold leading-[1.15] tracking-tight text-[#2B2219] sm:text-4xl lg:text-[46px]">
              Roti Hangat, Kue Lembut &amp; Snack Box untuk Setiap Momen.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              43+ pilihan roti manis, mille crepes, pizza homemade, dan paket
              snack box mulai Rp10.000/box. Buka setiap hari{" "}
              {STORE.operatingHours}.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/menu"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#5A3A25] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brown-dark"
              >
                <span>Katalog Produk</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/snack-box"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-warm bg-white px-5 py-2.5 text-sm font-semibold text-espresso transition-colors hover:border-brown/50 hover:bg-cream-soft"
              >
                <span>Paket Snack Box</span>
              </Link>
            </div>

            {/* Trust Stats */}
            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-border-warm/80 pt-6 sm:grid-cols-4">
              <div>
                <p className="font-display text-xl font-bold text-[#2B2219]">
                  43+
                </p>
                <p className="text-xs text-muted">Varian Roti &amp; Kue</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#2B2219]">
                  Rp4.000
                </p>
                <p className="text-xs text-muted">Harga Roti Mulai</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#2B2219]">
                  07.00–19.00
                </p>
                <p className="text-xs text-muted">Buka Setiap Hari</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#2B2219]">
                  3–4 Hari
                </p>
                <p className="text-xs text-muted">Tahan Suhu Ruang</p>
              </div>
            </div>
          </div>

          {/* Hero Storefront Photo */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-border-warm bg-white shadow-sm">
              <img
                src={STORE.heroPhotoUrl}
                alt="Toko Roti DimoDali di Minggir, Sleman"
                className="h-[240px] w-full object-cover object-[center_28%] sm:h-[320px] lg:h-[350px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-espresso">
                    Jam Operasional • {STORE.operatingHours}
                  </p>
                  <p className="text-[11px] text-muted">
                    Self Pick-Up di Toko atau GoSend / GrabExpress
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    openNow
                      ? "bg-[#E3F2E8] text-[#2E6F47]"
                      : "bg-cream-muted text-brown"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      openNow ? "bg-[#2E6F47]" : "bg-brown"
                    }`}
                  />
                  <span>{openNow ? "BUKA" : "PO AKTIF"}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — PRODUK UNGGULAN DIMODALI */}
      <section
        id="produk-unggulan"
        className="border-y border-border-warm/60 bg-[#F7EBDB] py-12 lg:py-16"
      >
        <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#2B2219] sm:text-3xl">
                Produk Unggulan DimoDali
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                Menu favorit pelanggan untuk camilan keluarga, hantaran, hingga
                pesanan acara.
              </p>
            </div>
            <Link
              to="/menu"
              className="text-xs font-semibold text-brown underline-offset-4 hover:underline sm:text-sm"
            >
              Lihat Katalog Produk →
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {featuredProducts.map((product) => {
              const { unitPrice, unitLabel } = resolveProductPricing(product);
              const isMintBadge = product.badge_variant === "mint";

              return (
                <article
                  key={product.item_id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border-warm/80 bg-white shadow-2xs transition-all hover:-translate-y-0.5 hover:border-brown/40"
                >
                  <div className="h-32 w-full sm:h-44">
                    <ProductImage
                      src={product.image_url}
                      fallbackSrc={product.fallback_image_url}
                      alt={product.name}
                      label={product.display_category || product.category}
                      className="h-full w-full !rounded-none !border-0"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                    <div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:text-[11px] ${
                          isMintBadge
                            ? "bg-[#E3F2E8] text-[#2E6F47]"
                            : "bg-[#FFE7D6] text-[#8A4B22]"
                        }`}
                      >
                        {product.badge_text}
                      </span>

                      <h3 className="mt-2 line-clamp-1 font-sans text-sm font-bold text-[#2B2219] sm:text-base">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-muted sm:text-xs">
                        {product.display_category ||
                          product.category.replace(" dan ", " & ")}
                      </p>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3.5">
                      <p className="text-xs font-bold tabular-nums text-[#2B2219] sm:text-sm">
                        {formatRupiah(unitPrice)}{" "}
                        <span className="font-normal text-muted">
                          / {unitLabel}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => addSingleItem(product, 1)}
                        className="inline-flex items-center justify-center rounded-full bg-[#5A3A25] px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-brown-dark sm:text-xs"
                      >
                        Pesan
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 03 — TENTANG DIMODALI & PROMO ACARA SPESIAL */}
      <section
        id="tentang"
        className="mx-auto max-w-[1312px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A5226]">
              TENTANG KAMI
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-[#2B2219] sm:text-3xl">
              Tentang DimoDali
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-[15px]">
              Berdiri sejak 2020 di Sidomulyo, Sendangrejo, Minggir, Sleman,
              DimoDali menghadirkan aneka pilihan roti dan sajian rumahan lezat
              tanpa pengawet yang cocok untuk menemani berbagai momen spesial
              Anda. Aneka roti dan snack tersedia untuk kebutuhan harian maupun
              pesanan snack box—pilih menu yang kamu suka dan pesan praktis
              langsung melalui WhatsApp.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border-warm/80 bg-white/80 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                  <CreditCard className="h-4 w-4 text-caramel-deep" />
                  <span>Pembayaran Fleksibel</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Tunai &amp; QRIS di toko, atau Transfer Bank untuk PO (DP 50%
                  jika ≥ Rp1 juta).
                </p>
              </div>
              <div className="rounded-xl border border-border-warm/80 bg-white/80 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                  <Truck className="h-4 w-4 text-caramel-deep" />
                  <span>Pengambilan Mudah</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Self Pick-Up di toko atau layanan GoSend / GrabExpress mandiri.
                </p>
              </div>
              <div className="rounded-xl border border-border-warm/80 bg-white/80 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                  <Clock className="h-4 w-4 text-caramel-deep" />
                  <span>Ketentuan Pre-Order</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Roti satuan &amp; hantaran min. PO H-1; Paket Snack Box (min.
                  20 box) PO H-3.
                </p>
              </div>
            </div>
          </div>

          {/* Kartu Promo Acara Spesial */}
          <aside className="rounded-2xl border border-border-warm/70 bg-[#F7EBDB] p-6 lg:col-span-4 lg:p-7">
            <h3 className="font-display text-xl font-bold text-[#2B2219]">
              Ada acara spesial?
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-muted sm:text-sm">
              Snack box praktis untuk rapat, hadiah, pengajian, arisan, dan
              momen bersama. Mulai Rp10.000/box atau racik sendiri sesuai
              budget.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to="/snack-box"
                className="inline-flex items-center justify-center rounded-xl bg-[#5A3A25] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brown-dark"
              >
                Lihat Snack Box
              </Link>
              <Link
                to="/chat-ai"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brown/30 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-brown transition-colors hover:bg-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Konsultasi AI</span>
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* 03B — TESTIMONI PELANGGAN & KLASIFIKASI SENTIMEN AI */}
      <TestimonialSection />

      {/* 04 — LOKASI & KONTAK */}
      <section
        id="lokasi"
        className="mx-auto max-w-[1312px] px-4 pb-16 pt-2 sm:px-6 lg:px-8 lg:pb-20"
      >
        <div className="grid grid-cols-1 items-center gap-7 rounded-3xl border border-border-warm/80 bg-white/70 p-4 sm:p-6 lg:grid-cols-12 lg:gap-10 lg:bg-transparent lg:border-0 lg:p-0">
          <div className="lg:col-span-5">
            <img
              src={STORE.locationPhotoUrl}
              alt="Lokasi Toko Roti DimoDali di Sidomulyo, Minggir, Sleman"
              className="h-[250px] w-full rounded-2xl border border-border-warm object-cover object-[center_12%] shadow-xs sm:h-[320px]"
            />
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-[#2B2219] sm:text-3xl">
              Kunjungi Toko Roti DimoDali
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              {STORE.shortAddress} • Buka Setiap Hari {STORE.operatingHours} •
              Pembayaran Tunai, QRIS &amp; Transfer Bank.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={waLink()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#507C5B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#3F6549] sm:text-sm"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat WhatsApp ({STORE.displayWa})</span>
              </a>

              <a
                href={STORE.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-border-warm bg-white px-5 py-2.5 text-xs font-semibold text-espresso transition-colors hover:border-brown/50 hover:bg-cream-soft sm:text-sm"
              >
                <MapPin className="h-4 w-4 text-brown" />
                <span>Buka Google Maps</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
