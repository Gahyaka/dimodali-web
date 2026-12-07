import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Loader2,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import ProductImage from "../components/ProductImage";
import { useCart } from "../context/useCart";
import { fetchProducts, getApiErrorMessage } from "../services/api";
import { formatRupiah, resolveProductPricing } from "../utils/orderUtils";

function ProductCard({ product, onAdd }) {
  const minQty = product.min_order_po || 1;
  const [qty, setQty] = useState(minQty);
  const { unitPrice, unitLabel } = resolveProductPricing(product);

  const handleDecrease = () => setQty((prev) => Math.max(minQty, prev - 1));
  const handleIncrease = () => setQty((prev) => Math.min(1000, prev + 1));

  const highlightBadge = product.is_best_seller
    ? { label: "Favorit", cls: "bg-caramel-deep text-white" }
    : (product.po_days || 1) >= 3
      ? { label: `PO H-${product.po_days}`, cls: "bg-wa text-white" }
      : null;

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border-warm bg-white p-4 transition-colors hover:border-brown/45 sm:p-5">
      {/* Desktop Card Image / Mobile Compact Row */}
      <div className="flex min-w-0 gap-3.5 sm:flex-col sm:gap-0">
        <div className="relative h-20 w-20 shrink-0 sm:mb-4 sm:h-48 sm:w-full">
          <ProductImage
            src={product.image_url}
            fallbackSrc={product.fallback_image_url}
            alt={product.name}
            label={product.category}
            className="h-full w-full"
            compact={false}
          />
          {highlightBadge && (
            <span
              className={`hidden sm:inline-flex absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${highlightBadge.cls}`}
            >
              {highlightBadge.label}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p className="text-xs font-medium text-caramel-deep">
              {product.category}
            </p>
            {highlightBadge && (
              <span
                className={`sm:hidden rounded-full px-2 py-0.5 text-[11px] font-semibold ${highlightBadge.cls}`}
              >
                {highlightBadge.label}
              </span>
            )}
          </div>
          <h3 className="mt-0.5 break-words text-base font-bold leading-snug text-espresso">
            {product.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
            {product.description}
          </p>

          {Array.isArray(product.package_items) &&
            product.package_items.length > 0 && (
              <p className="mt-2.5 border-t border-border-warm/70 pt-2 text-xs text-brown">
                <span className="font-semibold">Isi paket: </span>
                {product.package_items.map((pi) => pi.name).join(", ")}
              </p>
            )}
        </div>
      </div>

      <div className="mt-auto pt-3.5">
        <div className="border-t border-border-warm/80 pt-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <div className="tabular-nums">
              <span className="font-display text-lg font-bold text-brown">
                {formatRupiah(unitPrice)}
              </span>
              <span className="ml-1 text-xs text-muted">/ {unitLabel}</span>
            </div>
            <span className="text-xs text-muted">
              {minQty > 1
                ? `Min. ${minQty} ${unitLabel}`
                : `Tahan ${product.shelf_life?.split("(")[0]?.trim() || "2–3 hari"}`}
            </span>
          </div>

          {product.is_snackbox_eligible && (
            <p className="mt-1 text-xs font-medium text-caramel-deep">
              Tersedia untuk isian Custom Snack Box
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex shrink-0 items-center rounded-xl border border-border-warm bg-cream p-0.5">
              <button
                type="button"
                onClick={handleDecrease}
                disabled={qty <= minQty}
                aria-label={`Kurangi jumlah ${product.name}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted disabled:opacity-35"
              >
                −
              </button>
              <span className="min-w-[26px] text-center text-xs font-bold tabular-nums text-espresso">
                {qty}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                aria-label={`Tambah jumlah ${product.name}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.is_available === false}
              onClick={() => onAdd(product, qty)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-brown px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>
                {product.is_available === false ? "Habis" : "Tambah"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MenuPage() {
  const { addSingleItem, cartCount } = useCart();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyBestSeller, setOnlyBestSeller] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchProducts({ available_only: "true" })
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Gagal memuat katalog menu DimoDali."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadProducts = () => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  };

  const filteredProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "Semua" && p.category !== selectedCategory) {
        return false;
      }
      if (onlyBestSeller && !p.is_best_seller) {
        return false;
      }
      if (!keyword) return true;
      const inName = p.name.toLowerCase().includes(keyword);
      const inDesc = (p.description || "").toLowerCase().includes(keyword);
      const inCat = (p.category || "").toLowerCase().includes(keyword);
      const inTags = Array.isArray(p.tags)
        ? p.tags.some((t) => t.toLowerCase().includes(keyword))
        : false;
      return inName || inDesc || inCat || inTags;
    });
  }, [products, selectedCategory, onlyBestSeller, searchQuery]);

  return (
    <div className="min-h-screen bg-cream">
      <section className="mx-auto max-w-[1288px] px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        {/* Page Heading */}
        <div className="flex flex-col gap-4 border-b border-border-warm pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-espresso sm:text-4xl">
              Katalog Produk
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Roti manis, bolen pisang, pizza, kue basah, hingga hantaran
              buatan rumahan Minggir, Sleman. Pilih jumlah lalu konfirmasi via
              WhatsApp.
            </p>
          </div>
          <p className="text-xs font-medium text-brown lg:text-right">
            PO satuan min. H-1 · Custom Snack Box min. H-3
          </p>
        </div>

        {/* Search & Category Chips */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="menuSearch" className="sr-only">
              Cari produk DimoDali
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="menuSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bolen, keju, karipap..."
              className="min-h-[44px] w-full rounded-xl border border-border-warm bg-white py-2.5 pl-10 pr-12 text-sm text-espresso placeholder:text-muted focus:border-brown focus-visible:outline-none focus:ring-2 focus:ring-brown"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-espresso"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori produk">
            <button
              type="button"
              aria-pressed={selectedCategory === "Semua" && !onlyBestSeller}
              onClick={() => {
                setSelectedCategory("Semua");
                setOnlyBestSeller(false);
              }}
              className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === "Semua" && !onlyBestSeller
                  ? "border-brown bg-brown text-white"
                  : "border-border-warm bg-white text-brown hover:bg-cream-soft"
              }`}
            >
              Semua ({products.length})
            </button>

            <button
              type="button"
              aria-pressed={onlyBestSeller}
              onClick={() => setOnlyBestSeller((prev) => !prev)}
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                onlyBestSeller
                  ? "border-caramel-deep bg-caramel-deep text-white"
                  : "border-border-warm bg-white text-brown hover:bg-cream-soft"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span>Favorit</span>
            </button>

            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "border-brown bg-brown text-white"
                    : "border-border-warm bg-white text-brown hover:bg-cream-soft"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Status Bar */}
        {!loading && !error && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              Menampilkan{" "}
              <span className="font-semibold text-espresso">
                {filteredProducts.length} produk
              </span>
              {selectedCategory !== "Semua" ? ` pada kategori ${selectedCategory}` : ""}
            </p>
            {cartCount > 0 && (
              <Link
                to="/rincian-pesanan"
                className="font-semibold text-brown underline decoration-caramel-deep underline-offset-4 hover:text-caramel-deep"
              >
                Lihat Rincian Pesanan ({cartCount} item) →
              </Link>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-border-warm bg-white py-16 text-center"
          >
            <Loader2 className="h-8 w-8 animate-spin text-caramel-deep" />
            <p className="mt-3 text-sm font-medium text-brown">
              Memuat katalog produk DimoDali...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-danger-border bg-danger-bg px-6 py-10 text-center"
          >
            <AlertCircle className="h-8 w-8 text-danger" />
            <h2 className="mt-2 text-base font-bold text-espresso">
              Katalog Gagal Dimuat
            </h2>
            <p className="mt-1 max-w-md text-xs text-danger-text">{error}</p>
            <button
              type="button"
              onClick={loadProducts}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brown px-4 py-2.5 text-xs font-semibold text-white hover:bg-brown-dark"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Muat Ulang
            </button>
          </div>
        )}

        {/* Empty Filter Result */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="mt-8 rounded-2xl border border-border-warm bg-white px-6 py-12 text-center">
            <p className="text-sm font-semibold text-espresso">
              Tidak ada produk yang cocok dengan pencarianmu.
            </p>
            <p className="mt-1 text-xs text-muted">
              Coba kata kunci lain atau tampilkan semua kategori.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Semua");
                setOnlyBestSeller(false);
              }}
              className="mt-4 rounded-xl bg-cream-soft border border-brown px-4 py-2 text-xs font-semibold text-brown hover:bg-brown hover:text-white"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.item_id}
                product={product}
                onAdd={addSingleItem}
              />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Ordering Guide Strip */}
      <section className="border-t border-border-warm bg-cream-muted">
        <div className="mx-auto grid max-w-[1288px] grid-cols-1 items-start gap-8 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
          <div className="min-w-0 md:col-span-7">
            <h2 className="text-2xl font-bold tracking-tight text-espresso">
              Pesan untuk acara atau hantaran?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-brown">
              Selain menu satuan, kamu bisa meracik paket Custom Snack Box
              sesuai anggaran acara. Semua hitungan biaya dan jadwal PO dirangkum
              langsung ke format WhatsApp DimoDali.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/snack-box"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brown px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-brown-dark"
              >
                <Package className="h-4 w-4" />
                <span>Racik Custom Snack Box</span>
              </Link>
              <Link
                to="/rincian-pesanan"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brown bg-white px-5 py-3 text-xs font-semibold text-brown transition-colors hover:bg-cream-soft"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Buka Rincian Pesanan ({cartCount})</span>
              </Link>
              <Link
                to="/chat-ai"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-semibold text-brown underline decoration-caramel-deep underline-offset-4 hover:text-caramel-deep"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Tanya Asisten Menu</span>
              </Link>
            </div>
          </div>

          <div className="min-w-0 border-t border-brown/15 pt-5 md:col-span-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <h3 className="text-sm font-bold text-espresso">
              Ketentuan Pre-Order (PO)
            </h3>
            <ul className="mt-3 divide-y divide-brown/10 text-xs leading-relaxed text-brown">
              <li className="pb-2.5">
                <strong>Roti Besar &amp; Box Hantaran:</strong> Tanpa minimal
                order (bisa pesan 1 item/box; box roti manis maks. 10 pcs/box),
                PO minimal H-1 sebelum pengambilan/pengiriman.
              </li>
              <li className="py-2.5">
                <strong>Snack Box (Ukuran Kecil):</strong> Minimal 20 box, PO
                minimal H-3 sebelum acara (Paket Standar Rp10.000 pilihan
                A/B/C atau Custom + dus Rp1.000/box).
              </li>
              <li className="pt-2.5">
                <strong>DP 50%:</strong> Wajib untuk setiap pemesanan dengan
                total transaksi minimal Rp1.000.000.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
