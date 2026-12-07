import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Package,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "../context/useCart";
import { createOrder, getApiErrorMessage } from "../services/api";
import {
  buildPreviewWhatsappMessage,
  formatIndonesianDate,
  formatRupiah,
} from "../utils/orderUtils";

function ConfirmOrderDialog({
  open,
  submitting,
  singleCount,
  snackBoxCount,
  hantaranBoxCount = 0,
  pickupDate,
  notes,
  grandTotal,
  dpAmount,
  onClose,
  onConfirm,
}) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus();
      }
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-espresso/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-order-title"
        aria-describedby="confirm-order-desc"
        className="w-full max-w-md animate-fade-in rounded-2xl border border-border-warm bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="confirm-order-title"
              className="text-xl font-bold text-espresso"
            >
              Konfirmasi Pemesanan
            </h2>
            <p
              id="confirm-order-desc"
              className="mt-1 text-xs leading-relaxed text-muted"
            >
              Pastikan rincian di bawah sudah sesuai sebelum pesanan dicatat dan
              diteruskan ke WhatsApp Toko Roti DimoDali.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup dialog konfirmasi"
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-cream-soft hover:text-espresso disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-border-warm bg-cream p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted">Ringkasan Item</span>
            <span className="font-semibold text-espresso">
              {[
                singleCount > 0 ? `${singleCount} menu satuan` : "",
                hantaranBoxCount > 0 ? `${hantaranBoxCount} box hantaran` : "",
                snackBoxCount > 0 ? `${snackBoxCount} paket snack box` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted">Tanggal Pengambilan</span>
            <span className="font-semibold text-espresso">
              {formatIndonesianDate(pickupDate)}
            </span>
          </div>

          {notes.trim() && (
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span className="shrink-0 text-muted">Catatan</span>
              <span className="min-w-0 break-words text-right font-medium text-espresso">
                {notes.trim()}
              </span>
            </div>
          )}

          <hr className="border-dashed border-border-warm" />

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-espresso">Total Estimasi</span>
            <span className="font-display text-lg font-bold tabular-nums text-brown">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          {dpAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-caramel-deep">
              <span className="font-semibold">Wajib DP 50%</span>
              <span className="font-bold tabular-nums">
                {formatRupiah(dpAmount)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-warm bg-white px-4 py-2.5 text-xs font-semibold text-brown transition-colors hover:bg-cream-soft disabled:opacity-45"
          >
            Batal, Cek Lagi
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-wa px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-wa-dark disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4 w-4" />
            )}
            <span>
              {submitting ? "Memproses Pesanan..." : "Ya, Pesan via WhatsApp"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RincianPesananPage() {
  const {
    singleItems,
    snackBoxes,
    hantaranBoxes,
    updateSingleQty,
    removeSingleItem,
    updateSnackBoxCount,
    removeSnackBox,
    updateHantaranBoxCount,
    removeHantaranBox,
    clearCart,
    singleItemsTotal,
    snackBoxesTotal,
    hantaranBoxesTotal,
    grandTotal,
    dpAmount,
    requiredPoDays,
    todayWib,
    earliestPickupDate,
    showToast,
  } = useCart();

  const [customPickupDate, setCustomPickupDate] = useState(null);
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const pickupDate = customPickupDate ?? earliestPickupDate;
  const setPickupDate = (value) => setCustomPickupDate(value);

  const isEmpty =
    singleItems.length === 0 &&
    snackBoxes.length === 0 &&
    hantaranBoxes.length === 0;

  const dateError = useMemo(() => {
    if (!pickupDate || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
      return "Tanggal pengambilan wajib dipilih.";
    }
    if (pickupDate <= todayWib) {
      return `Pemesanan hari yang sama (H-0) ditolak. Minimal PO H-${requiredPoDays} (${formatIndonesianDate(earliestPickupDate)}).`;
    }
    if (pickupDate < earliestPickupDate) {
      return `Tanggal pengambilan terlalu dekat. Minimal PO H-${requiredPoDays} (${formatIndonesianDate(earliestPickupDate)}).`;
    }
    return "";
  }, [pickupDate, todayWib, requiredPoDays, earliestPickupDate]);

  const closeConfirmDialog = () => {
    if (submitting) return;
    setConfirmOpen(false);
  };

  const openConfirmDialog = () => {
    if (isEmpty || dateError || submitting) return;
    setSubmitError("");
    setConfirmOpen(true);
  };

  const previewMessage = useMemo(() => {
    if (receipt) return receipt.whatsapp_message;
    return buildPreviewWhatsappMessage({
      pickupDate,
      notes,
      singleItems,
      snackBoxes,
      hantaranBoxes,
      totalAmount: grandTotal,
      dpAmount,
    });
  }, [
    receipt,
    pickupDate,
    notes,
    singleItems,
    snackBoxes,
    hantaranBoxes,
    grandTotal,
    dpAmount,
  ]);

  const handleCheckout = async () => {
    if (isEmpty || dateError || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        pickup_date: pickupDate,
        notes: notes.trim(),
        single_items: singleItems.map((item) => ({
          item_id: item.item_id,
          quantity: item.quantity,
          order_unit: item.orderUnit,
        })),
        snack_boxes: snackBoxes.map((box) => ({
          box_count: box.boxCount,
          budget_per_box: box.budgetPerBox || null,
          items: box.contents.map((c) => ({
            item_id: c.item_id,
            qty_per_box: c.qtyPerBox,
          })),
        })),
        hantaran_boxes: hantaranBoxes.map((box) => ({
          box_count: box.boxCount,
          items: box.contents.map((c) => ({
            item_id: c.item_id,
            qty_per_box: c.qtyPerBox,
          })),
        })),
      };

      const data = await createOrder(payload);
      setConfirmOpen(false);
      setReceipt(data);
      clearCart();
      showToast(`Pesanan ${data.order_code} berhasil dicatat!`);
      window.open(data.whatsapp_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setConfirmOpen(false);
      setSubmitError(
        getApiErrorMessage(
          err,
          "Gagal menyimpan pesanan. Silakan coba lagi beberapa saat.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(previewMessage);
      showToast("Teks rincian pesanan disalin ke clipboard.");
    } catch {
      showToast("Gagal menyalin teks.", "info");
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      <section className="mx-auto max-w-[1288px] px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        {/* Heading */}
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-espresso sm:text-4xl">
            Rincian Pesanan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Cek pilihanmu, tentukan tanggal pengambilan, lalu kirim konfirmasi
            otomatis ke WhatsApp Toko Roti DimoDali.
          </p>
        </div>

        {/* Completed Order Receipt */}
        {receipt && (
          <div
            role="status"
            aria-live="polite"
            className="mt-7 rounded-2xl border border-success-border bg-success-bg p-6 text-success-text"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-2 text-base font-bold">
                  <CheckCircle2 className="h-5 w-5 text-wa" />
                  <span>Pesanan Berhasil Dicatat ({receipt.order_code})</span>
                </p>
                <p className="text-xs leading-relaxed text-success-text/90">
                  Total estimasi{" "}
                  <strong>{formatRupiah(receipt.total_amount)}</strong> untuk
                  pengambilan tanggal{" "}
                  <strong>{formatIndonesianDate(receipt.pickup_date)}</strong>.
                  {receipt.dp_amount > 0
                    ? ` Wajib DP 50% sebesar ${formatRupiah(receipt.dp_amount)}.`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={receipt.whatsapp_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-wa px-4 py-2.5 text-xs font-semibold text-white hover:bg-wa-dark"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>Buka WhatsApp Sekarang</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-wa bg-white px-3.5 py-2.5 text-xs font-semibold text-success-text hover:bg-success-soft"
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  <span>Salin Pesan</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {isEmpty && !receipt ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-border-warm bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cream-soft text-brown">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-espresso">
              Keranjang Pesanan Masih Kosong
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted">
              Pilih aneka roti, cake, atau racik paket Custom Snack Box terlebih
              dahulu untuk melihat rincian dan membuat pesan WhatsApp otomatis.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/menu"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brown px-5 py-3 text-xs font-semibold text-white hover:bg-brown-dark"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>Lihat Katalog Produk</span>
              </Link>
              <Link
                to="/snack-box"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brown bg-white px-5 py-3 text-xs font-semibold text-brown hover:bg-cream-soft"
              >
                <Package className="h-4 w-4 shrink-0" />
                <span>Racik Custom Snack Box</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left Column: Info Form + Cart Items + WA Preview */}
            <div className="min-w-0 space-y-5 lg:col-span-7">
              {/* Card 1: Informasi Pengambilan & Catatan (NO PII) */}
              {!isEmpty && (
                <div className="rounded-2xl border border-border-warm bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-espresso">
                    Informasi Pengambilan &amp; Catatan
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Tidak perlu membuat akun atau mengisi nomor HP di web —
                    konfirmasi dilanjutkan langsung lewat WhatsApp kamu.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label
                        htmlFor="checkoutPickupDate"
                        className="block text-xs font-semibold text-espresso"
                      >
                        Tanggal Pengambilan (Min. PO H-{requiredPoDays})
                      </label>
                      <div className="mt-1.5 flex min-h-[44px] items-center gap-2 rounded-xl border border-border-warm bg-cream px-3 py-2 focus-within:border-brown focus-within:ring-2 focus-within:ring-brown">
                        <Calendar className="h-4 w-4 shrink-0 text-caramel-deep" />
                        <input
                          id="checkoutPickupDate"
                          type="date"
                          value={pickupDate}
                          aria-invalid={Boolean(dateError)}
                          aria-describedby={dateError ? "pickupDateHint pickupDateError" : "pickupDateHint"}
                          onChange={(e) => setPickupDate(e.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-espresso focus:outline-none focus-visible:outline-none"
                        />
                      </div>
                      <p id="pickupDateHint" className="mt-1 text-xs text-muted">
                        Paling cepat{" "}
                        <strong>{formatIndonesianDate(earliestPickupDate)}</strong>
                        {requiredPoDays >= 3 ? " (karena ada Snack Box / Kue Basah)" : ""}
                      </p>
                      {dateError && (
                        <p
                          id="pickupDateError"
                          role="alert"
                          className="mt-1.5 inline-flex items-start gap-1 text-xs font-medium text-danger"
                        >
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{dateError}</span>
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="checkoutNotes"
                        className="block text-xs font-semibold text-espresso"
                      >
                        Catatan Pesanan (Opsional)
                      </label>
                      <textarea
                        id="checkoutNotes"
                        rows={2}
                        maxLength={300}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Misal: Dikemas terpisah, diambil pukul 09.00 WIB..."
                        className="mt-1.5 w-full rounded-xl border border-border-warm bg-cream px-3 py-2 text-sm text-espresso placeholder:text-muted focus:border-brown focus:ring-2 focus:ring-brown focus-visible:outline-none"
                      />
                      <p className="mt-0.5 text-right text-xs text-muted">
                        {notes.length}/300
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Card 2: Unified Item Ledger */}
              {!isEmpty && (
                <div className="overflow-hidden rounded-2xl border border-border-warm bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-warm px-5 py-4 sm:px-6">
                    <h2 className="text-lg font-bold text-espresso">
                      Daftar Pesanan
                    </h2>
                    <span className="text-xs font-medium text-muted">
                      {singleItems.length} menu satuan ·{" "}
                      {hantaranBoxes.length} box hantaran · {snackBoxes.length}{" "}
                      paket snack box
                    </span>
                  </div>

                  <div className="divide-y divide-border-warm">
                    {/* Single items */}
                    {singleItems.map((item) => (
                      <div
                        key={item.item_id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-espresso">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-muted">
                            {item.category} · {formatRupiah(item.unitPrice)} /{" "}
                            {item.unitLabel}
                            {item.minOrderPo > 1
                              ? ` · Min. ${item.minOrderPo} ${item.unitLabel}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                          <div className="inline-flex items-center rounded-xl border border-border-warm bg-cream p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSingleQty(item.item_id, item.quantity - 1)
                              }
                              disabled={item.quantity <= (item.minOrderPo || 1)}
                              aria-label={`Kurangi ${item.name}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted disabled:opacity-35"
                            >
                              −
                            </button>
                            <span className="min-w-[46px] text-center text-xs font-semibold tabular-nums text-espresso">
                              {item.quantity} {item.unitLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateSingleQty(item.item_id, item.quantity + 1)
                              }
                              aria-label={`Tambah ${item.name}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeSingleItem(item.item_id)}
                            aria-label={`Hapus ${item.name}`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-danger hover:bg-danger-bg hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>

                          <span className="min-w-[88px] text-right text-sm font-bold tabular-nums text-espresso">
                            {formatRupiah(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Hantaran Boxes */}
                    {hantaranBoxes.map((box, index) => (
                      <div
                        key={box.id}
                        className="flex flex-col gap-3 bg-cream/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-espresso">
                              {box.title || `Box Hantaran #${index + 1}`} (
                              {box.boxCount} box)
                            </p>
                            <span className="rounded-full bg-[#FFE7D6] px-2 py-0.5 text-xs font-semibold text-[#8A4B22]">
                              Box Hantaran · H-1
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-brown">
                            Isi ({box.totalPcsPerBox}/10 pcs per box):{" "}
                            {box.contents
                              .map((c) => `${c.name} (${c.qtyPerBox}x)`)
                              .join(", ")}{" "}
                            ({formatRupiah(box.costPerBox)}/box)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                          <div className="inline-flex items-center rounded-xl border border-border-warm bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateHantaranBoxCount(box.id, box.boxCount - 1)
                              }
                              disabled={box.boxCount <= 1}
                              aria-label={`Kurangi jumlah ${box.title || `Box Hantaran #${index + 1}`}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted disabled:opacity-35"
                            >
                              −
                            </button>
                            <span className="min-w-[54px] text-center text-xs font-semibold tabular-nums text-espresso">
                              {box.boxCount} box
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateHantaranBoxCount(box.id, box.boxCount + 1)
                              }
                              aria-label={`Tambah jumlah ${box.title || `Box Hantaran #${index + 1}`}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeHantaranBox(box.id)}
                            aria-label={`Hapus ${box.title || `Box Hantaran #${index + 1}`}`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-danger hover:bg-danger-bg hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>

                          <span className="min-w-[88px] text-right text-sm font-bold tabular-nums text-espresso">
                            {formatRupiah(box.costPerBox * box.boxCount)}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Custom Snack Boxes */}
                    {snackBoxes.map((box, index) => (
                      <div
                        key={box.id}
                        className="flex flex-col gap-3 bg-cream-soft/75 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-espresso">
                              {box.title || `Paket Custom Snack Box #${index + 1}`}{" "}
                              ({box.boxCount} box)
                            </p>
                            <span className="rounded-full bg-cream-muted px-2 py-0.5 text-xs font-semibold text-brown">
                              Custom Snack Box
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-brown">
                            Isi:{" "}
                            {box.contents
                              .map((c) => `${c.name} (${c.qtyPerBox}x)`)
                              .join(", ")}{" "}
                            + Dus ({formatRupiah(box.costPerBox)}/box)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                          <div className="inline-flex items-center rounded-xl border border-border-warm bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSnackBoxCount(box.id, box.boxCount - 5)
                              }
                              disabled={box.boxCount <= (box.minOrder || 20)}
                              aria-label={`Kurangi jumlah ${box.title || `Paket Custom Snack Box #${index + 1}`}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted disabled:opacity-35"
                            >
                              −
                            </button>
                            <span className="min-w-[54px] text-center text-xs font-semibold tabular-nums text-espresso">
                              {box.boxCount} box
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateSnackBoxCount(box.id, box.boxCount + 5)
                              }
                              aria-label={`Tambah jumlah ${box.title || `Paket Custom Snack Box #${index + 1}`}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeSnackBox(box.id)}
                            aria-label={`Hapus ${box.title || `Paket Custom Snack Box #${index + 1}`}`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-danger hover:bg-danger-bg hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>

                          <span className="min-w-[88px] text-right text-sm font-bold tabular-nums text-espresso">
                            {formatRupiah(box.costPerBox * box.boxCount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Card 3: Preview Pesan WhatsApp */}
              <div className="rounded-2xl border border-border-warm bg-cream-muted p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-espresso">
                    Preview Pesan WhatsApp
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/90 px-3 py-2 text-xs font-semibold text-brown transition-colors hover:bg-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin</span>
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-espresso">
                  {previewMessage}
                </pre>
              </div>
            </div>

            {/* Right Column: Summary + Langkah Selanjutnya */}
            <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-span-5">
              {/* Ringkasan Pesanan */}
              {!isEmpty && (
                <div className="rounded-2xl border border-border-warm bg-white p-5 sm:p-6">
                  <h2 className="text-xl font-bold text-espresso">
                    Ringkasan Pesanan
                  </h2>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 text-muted">
                        Menu Satuan ({singleItems.length} jenis)
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-espresso">
                        {formatRupiah(singleItemsTotal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 text-muted">
                        Box Hantaran ({hantaranBoxes.length} paket)
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-espresso">
                        {formatRupiah(hantaranBoxesTotal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 text-muted">
                        Custom Snack Box ({snackBoxes.length} paket incl. dus)
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-espresso">
                        {formatRupiah(snackBoxesTotal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 text-muted">
                        Estimasi DP 50% (≥ Rp1 jt)
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-espresso">
                        {dpAmount > 0 ? formatRupiah(dpAmount) : "Belum wajib"}
                      </span>
                    </div>
                  </div>

                  <hr className="my-4 border-dashed border-border-warm" />

                  <div>
                    <p className="text-xs font-medium text-muted">
                      Total Keseluruhan
                    </p>
                    <p className="mt-0.5 font-display text-3xl font-bold tabular-nums text-brown">
                      {formatRupiah(grandTotal)}
                    </p>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="mt-4 rounded-xl border border-danger-border bg-danger-bg p-3.5 text-xs text-danger-dark"
                    >
                      <p className="font-semibold">{submitError}</p>
                      <button
                        type="button"
                        onClick={handleCopyMessage}
                        className="mt-2 inline-flex min-h-[44px] items-center font-bold underline"
                      >
                        Salin teks pesan untuk kirim manual ke WhatsApp
                      </button>
                    </div>
                  )}

                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      disabled={Boolean(dateError) || submitting}
                      onClick={openConfirmDialog}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-wa px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-wa-dark disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                      <span>
                        {submitting
                          ? "Menyimpan & Membuka WhatsApp..."
                          : "Pesan via WhatsApp"}
                      </span>
                    </button>

                    <Link
                      to="/menu"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border-warm bg-white px-4 py-2.5 text-xs font-semibold text-brown transition-colors hover:bg-cream"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Kembali ke Menu</span>
                    </Link>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    Konfirmasikan ketersediaan dan total dengan tim DimoDali
                    melalui WhatsApp sebelum pesanan diproduksi.
                  </p>
                </div>
              )}

              {/* Alur Konfirmasi (borderless editorial steps) */}
              <div className="px-1 pt-1">
                <h2 className="text-base font-bold text-espresso">
                  Alur Konfirmasi Pesanan
                </h2>
                <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-muted">
                  <li>
                    <strong className="text-espresso">1.</strong> Cek kembali
                    tanggal ambil (min. H-1 roti biasa / H-3 Snack Box).
                  </li>
                  <li>
                    <strong className="text-espresso">2.</strong> Klik{" "}
                    <strong className="text-espresso">
                      &ldquo;Pesan via WhatsApp&rdquo;
                    </strong>{" "}
                    untuk mencatat pesanan dan membuka chat otomatis ke admin.
                  </li>
                  <li>
                    <strong className="text-espresso">3.</strong> Admin
                    DimoDali mengonfirmasi slot produksi. Total ≥ Rp1.000.000
                    wajib DP 50% via transfer bank.
                  </li>
                </ol>
              </div>
            </aside>
          </div>
        )}
      </section>

      <ConfirmOrderDialog
        open={confirmOpen}
        submitting={submitting}
        singleCount={singleItems.length}
        snackBoxCount={snackBoxes.length}
        hantaranBoxCount={hantaranBoxes.length}
        pickupDate={pickupDate}
        notes={notes}
        grandTotal={grandTotal}
        dpAmount={dpAmount}
        onClose={closeConfirmDialog}
        onConfirm={handleCheckout}
      />
    </div>
  );
}
