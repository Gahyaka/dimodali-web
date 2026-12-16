import { Link } from "react-router-dom";
import { MessageCircle, Package, ShoppingBag } from "lucide-react";
import mascot from "../../assets/ai-mascot.png";
import ProductImage from "../ProductImage";
import { useCart } from "../../context/useCart";
import { formatRupiah, resolveProductPricing } from "../../utils/orderUtils";

export default function MessageBubble({
  role = "assistant",
  action = null,
  sources = [],
  detectedIntent = null,
  isFallback = false,
  children,
}) {
  const { addSingleItem } = useCart();
  const isUser = role === "user";
  const productSources = Array.isArray(sources)
    ? sources.filter((item) => {
        const { unitPrice } = resolveProductPricing(item);
        return Boolean(item?.item_id) && Number(unitPrice) > 0;
      })
    : [];

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#5A3A25] px-4 py-3 text-xs leading-relaxed text-white shadow-2xs sm:max-w-[75%] sm:text-sm">
          <p className="whitespace-pre-line">{children}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div
        className={`w-full max-w-[92%] rounded-2xl rounded-bl-sm border p-3.5 shadow-2xs sm:max-w-[84%] sm:p-4 ${
          isFallback
            ? "border-caramel/50 bg-[#FFF4E8]"
            : "border-border-warm bg-[#FFFDF9]"
        }`}
      >
        <div className="mb-1.5 flex items-center gap-2">
          <img
            src={mascot}
            alt=""
            className="h-5 w-5 rounded-full bg-[#FFE7D6] object-contain p-0.5"
          />
          <span className="text-[11px] font-bold text-[#8A4B22]">
            DimoDali AI
          </span>
          {isFallback && (
            <span className="rounded-full bg-[#FFE7D6] px-2 py-0.5 text-[10px] font-semibold text-[#8A4B22]">
              Mode Bantuan Cepat
            </span>
          )}
        </div>

        <div className="whitespace-pre-line text-xs leading-relaxed text-espresso sm:text-sm">
          {children}
        </div>

        {/* Kartu Produk Terkait dari RAG ChromaDB */}
        {productSources.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-border-warm/70 pt-3">
            <p className="text-[11px] font-semibold text-muted">
              Menu terkait di katalog resmi:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {productSources.slice(0, 4).map((item) => {
                const { unitPrice, unitLabel } = resolveProductPricing(item);
                return (
                  <div
                    key={item.item_id || item.name}
                    className="flex items-center gap-2.5 rounded-xl border border-border-warm/80 bg-white p-2"
                  >
                    <div className="h-12 w-12 shrink-0">
                      <ProductImage
                        src={item.image_url}
                        fallbackSrc={item.fallback_image_url}
                        alt={item.name}
                        label={item.category}
                        className="h-full w-full !rounded-lg"
                        compact
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-espresso">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-semibold text-brown">
                        {formatRupiah(unitPrice)} / {unitLabel}
                      </p>
                      {item.shelf_life && (
                        <p className="truncate text-[10px] text-muted">
                          Tahan: {item.shelf_life}
                        </p>
                      )}
                    </div>
                    {item.item_id && (
                      <button
                        type="button"
                        onClick={() => addSingleItem(item, item.min_order_po || 1)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#5A3A25] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-brown-dark"
                      >
                        <ShoppingBag className="h-3 w-3" />
                        <span>Pesan</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tombol Kontekstual: Simulator Snack Box atau Redirect WhatsApp */}
        {(action?.url || detectedIntent === "rekomendasi_paket") && (
          <div className="mt-3.5 flex flex-wrap gap-2 border-t border-border-warm/70 pt-3">
            {detectedIntent === "rekomendasi_paket" && (
              <Link
                to="/snack-box"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5A3A25] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brown-dark"
              >
                <Package className="h-3.5 w-3.5" />
                <span>Racik di Simulator Snack Box</span>
              </Link>
            )}

            {action?.url && (
              <a
                href={action.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#507C5B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F6549]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Lanjut Chat Admin via WhatsApp</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
