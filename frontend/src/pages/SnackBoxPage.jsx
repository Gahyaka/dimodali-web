import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import ProductImage from "../components/ProductImage";
import { useCart } from "../context/useCart";
import {
  createOrder,
  fetchProducts,
  fetchSnackboxRecommendations,
  getApiErrorMessage,
} from "../services/api";
import {
  addDaysToYmd,
  formatIndonesianDate,
  formatRupiah,
  getTodayWibString,
} from "../utils/orderUtils";

export default function SnackBoxPage() {
  const { addSnackBox, showToast } = useCart();

  const todayWib = useMemo(() => getTodayWibString(), []);
  const earliestSnackBoxDate = useMemo(() => addDaysToYmd(todayWib, 3), [todayWib]);

  const [eligibleItems, setEligibleItems] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recWarning, setRecWarning] = useState("");
  const [packagingFee, setPackagingFee] = useState(1000);
  const [minBoxOrder, setMinBoxOrder] = useState(20);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Builder form states
  const [activePresetId, setActivePresetId] = useState(null);
  const [activePresetTitle, setActivePresetTitle] = useState("Custom Snack Box");
  const [budgetInput, setBudgetInput] = useState("12000");
  const [boxCountInput, setBoxCountInput] = useState("20");
  const [pickupDate, setPickupDate] = useState(earliestSnackBoxDate);
  const [selectedQtyMap, setSelectedQtyMap] = useState({});
  const [itemCategoryFilter, setItemCategoryFilter] = useState("Semua");

  // Direct WA checkout states
  const [submittingDirect, setSubmittingDirect] = useState(false);
  const [directError, setDirectError] = useState("");
  const [directReceipt, setDirectReceipt] = useState(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchProducts({ snackbox_custom: "true", available_only: "true" }),
      fetchSnackboxRecommendations(),
    ])
      .then(([prodData, recData]) => {
        if (cancelled) return;
        const items = prodData.products || [];
        setEligibleItems(items);

        const fee =
          prodData.order_rules?.snack_box?.box_packaging_fee ??
          recData?.packaging_fee_per_box ??
          1000;
        const minOrder =
          prodData.order_rules?.snack_box?.min_order ??
          recData?.min_box_order ??
          20;

        setPackagingFee(fee);
        setMinBoxOrder(minOrder);
        setBoxCountInput(String(minOrder));

        if (recData?.degraded && recData?.warning) {
          setRecWarning(recData.warning);
        } else {
          setRecWarning("");
        }

        const recs = recData?.recommendations || [];
        setRecommendations(recs);

        const defaultRec = recs.find((r) => r.package_id === "REC-03") || recs[0];
        if (defaultRec && Array.isArray(defaultRec.items)) {
          const nextMap = {};
          for (const it of defaultRec.items) {
            nextMap[it.item_id] = (nextMap[it.item_id] || 0) + 1;
          }
          setSelectedQtyMap(nextMap);
          setActivePresetId(defaultRec.package_id);
          setActivePresetTitle(defaultRec.title);
          setBudgetInput(String(Math.max(12000, defaultRec.price_per_box || 12000)));
        }
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Gagal memuat data Simulator Snack Box."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadData = () => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  };

  const itemCategories = useMemo(
    () => ["Semua", ...new Set(eligibleItems.map((i) => i.category))],
    [eligibleItems],
  );

  const visibleItems = useMemo(() => {
    if (itemCategoryFilter === "Semua") return eligibleItems;
    return eligibleItems.filter((i) => i.category === itemCategoryFilter);
  }, [eligibleItems, itemCategoryFilter]);

  const applyRecommendation = (rec) => {
    const nextMap = {};
    for (const item of rec.items || []) {
      nextMap[item.item_id] = (nextMap[item.item_id] || 0) + 1;
    }
    setSelectedQtyMap(nextMap);
    setActivePresetId(rec.package_id);
    setActivePresetTitle(rec.title);
    setBudgetInput(String(rec.price_per_box || 12000));
    setDirectError("");
    setDirectReceipt(null);
    showToast(`Paket "${rec.title}" diterapkan ke simulator.`);
  };

  const updateItemQty = (itemId, delta) => {
    setActivePresetId(null);
    setActivePresetTitle("Custom Snack Box");
    setDirectError("");
    setSelectedQtyMap((prev) => {
      const current = prev[itemId] || 0;
      const next = Math.max(0, Math.min(20, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const selectedContents = useMemo(() => {
    return eligibleItems
      .filter((item) => (selectedQtyMap[item.item_id] || 0) > 0)
      .map((item) => ({
        item_id: item.item_id,
        name: item.name,
        unitPrice: item.price_per_unit,
        qtyPerBox: selectedQtyMap[item.item_id],
        poDays: item.po_days || 1,
      }));
  }, [eligibleItems, selectedQtyMap]);

  const parsedBudget = budgetInput.trim() === "" ? NaN : Number(budgetInput);
  const parsedBoxCount =
    boxCountInput.trim() === "" ? NaN : Number(boxCountInput);

  const itemsCostPerBox = useMemo(
    () =>
      selectedContents.reduce(
        (sum, item) => sum + item.unitPrice * item.qtyPerBox,
        0,
      ),
    [selectedContents],
  );

  const costPerBox = selectedContents.length > 0 ? itemsCostPerBox + packagingFee : 0;
  const safeBoxCount = Number.isInteger(parsedBoxCount) && parsedBoxCount > 0 ? parsedBoxCount : 0;
  const totalEstimasi = costPerBox * safeBoxCount;
  const dpAmount = totalEstimasi >= 1000000 ? Math.round(totalEstimasi * 0.5) : 0;

  // Comprehensive client-side validation matching Project Plan Tabel F + Backend orders.js
  const validationErrors = useMemo(() => {
    const errs = [];
    if (Number.isNaN(parsedBudget) || parsedBudget <= 0) {
      errs.push("Target budget per box wajib diisi dengan angka positif.");
    } else if (parsedBudget < 5000) {
      errs.push("Target budget per box minimal Rp5.000.");
    } else if (parsedBudget > 100000) {
      errs.push("Target budget per box maksimal Rp100.000.");
    }

    if (Number.isNaN(parsedBoxCount) || !Number.isInteger(parsedBoxCount) || parsedBoxCount <= 0) {
      errs.push("Jumlah box wajib diisi dengan angka bulat positif.");
    } else if (parsedBoxCount < minBoxOrder) {
      errs.push(`Minimal pemesanan Snack Box adalah ${minBoxOrder} box.`);
    } else if (parsedBoxCount > 1000) {
      errs.push("Maksimal pemesanan 1.000 box per transaksi.");
    }

    if (!pickupDate || !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
      errs.push("Tanggal pengambilan wajib dipilih.");
    } else if (pickupDate <= todayWib) {
      errs.push(
        `Tanggal hari ini (H-0) atau lewat ditolak. Minimal PO Snack Box adalah H-3 (${formatIndonesianDate(earliestSnackBoxDate)}).`,
      );
    } else if (pickupDate < earliestSnackBoxDate) {
      errs.push(
        `Pre-order Snack Box minimal H-3 (paling cepat ${formatIndonesianDate(earliestSnackBoxDate)}).`,
      );
    }

    if (selectedContents.length === 0) {
      errs.push("Pilih minimal 1 item isian snack box.");
    } else if (!Number.isNaN(parsedBudget) && parsedBudget >= 5000 && costPerBox > parsedBudget) {
      errs.push(
        `Biaya isi + dus (${formatRupiah(costPerBox)}/box) melebihi target budget (${formatRupiah(parsedBudget)}/box). Kurangi isi atau naikkan budget.`,
      );
    }

    return errs;
  }, [
    parsedBudget,
    parsedBoxCount,
    minBoxOrder,
    pickupDate,
    todayWib,
    earliestSnackBoxDate,
    selectedContents.length,
    costPerBox,
  ]);

  const isValid = validationErrors.length === 0;
  const remainingBudget =
    !Number.isNaN(parsedBudget) && costPerBox > 0 ? parsedBudget - costPerBox : null;

  const handleAddToCart = () => {
    if (!isValid) return;
    addSnackBox({
      title: activePresetTitle,
      boxCount: parsedBoxCount,
      budgetPerBox: parsedBudget,
      packagingFee,
      minOrder: minBoxOrder,
      itemsCostPerBox,
      costPerBox,
      contents: selectedContents,
    });
  };

  const handleDirectOrderWhatsapp = async () => {
    if (!isValid || submittingDirect) return;
    setSubmittingDirect(true);
    setDirectError("");
    setDirectReceipt(null);
    try {
      const payload = {
        pickup_date: pickupDate,
        notes: activePresetTitle !== "Custom Snack Box" ? `Preset: ${activePresetTitle}` : "",
        single_items: [],
        snack_boxes: [
          {
            box_count: parsedBoxCount,
            budget_per_box: parsedBudget,
            items: selectedContents.map((c) => ({
              item_id: c.item_id,
              qty_per_box: c.qtyPerBox,
            })),
          },
        ],
      };
      const result = await createOrder(payload);
      setDirectReceipt(result);
      showToast(`Pesanan ${result.order_code} tercatat! Membuka WhatsApp...`);
      window.open(result.whatsapp_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setDirectError(
        getApiErrorMessage(err, "Gagal membuat pesanan snack box ke server."),
      );
    } finally {
      setSubmittingDirect(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      <section className="mx-auto max-w-[1288px] px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">
        {/* Heading */}
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-espresso sm:text-4xl">
            Racik Snack Box-mu
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Atur budget per box, jumlah box (min. {minBoxOrder} box), tanggal
            pengambilan (PO min. H-3), atau pilih paket siap pakai di bawah.
          </p>
        </div>

        {/* Loading / Error */}
        {loading && (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-border-warm bg-white py-16">
            <Loader2 className="h-8 w-8 animate-spin text-caramel-deep" />
            <p className="mt-3 text-sm font-medium text-brown">
              Menyiapkan simulator Custom Snack Box...
            </p>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-danger-border bg-danger-bg px-6 py-10 text-center"
          >
            <AlertCircle className="h-8 w-8 text-danger" />
            <p className="mt-2 text-sm font-bold text-espresso">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brown px-4 py-2.5 text-xs font-semibold text-white hover:bg-brown-dark"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Paket Siap Pilih */}
            <div className="mt-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brown">
                  <Sparkles className="h-3.5 w-3.5 text-caramel-deep" />
                  <span>
                    Paket Siap Pilih — Klik untuk langsung mengisi simulasi di bawah
                  </span>
                </p>
              </div>

              {recWarning && (
                <div className="mt-2 rounded-xl border border-border-warm bg-cream-soft px-4 py-2.5 text-xs text-muted">
                  {recWarning}
                </div>
              )}

              {recommendations.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {recommendations.map((rec) => {
                    const isSelected = activePresetId === rec.package_id;
                    return (
                      <button
                        key={rec.package_id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => applyRecommendation(rec)}
                        className={`min-w-0 rounded-xl border p-3.5 text-left transition-colors ${
                          isSelected
                            ? "border-brown bg-cream-soft ring-1 ring-brown"
                            : "border-border-warm bg-white hover:border-brown/50"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                          <span className="text-xs font-medium text-caramel-deep">
                            {rec.category_tag}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-brown">
                            {formatRupiah(rec.price_per_box)}/box
                          </span>
                        </div>
                        <p className="mt-1 break-words text-sm font-bold text-espresso">
                          {rec.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {(rec.items || []).map((i) => i.name).join(" + ")} +
                          Dus
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Main 2-Column Builder */}
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Column: Config + Banner + Item Rows */}
              <div className="min-w-0 space-y-4 lg:col-span-7">
                {/* Config Ledger Strip */}
                <div className="overflow-hidden rounded-2xl border border-border-warm bg-white">
                  <div className="grid grid-cols-1 divide-y divide-border-warm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    {/* Target Budget */}
                    <div className="min-w-0 p-4 transition-colors focus-within:bg-cream-soft/60">
                      <label
                        htmlFor="budgetPerBox"
                        className="block text-xs font-semibold text-espresso"
                      >
                        Target Budget / Box
                      </label>
                      <div className="mt-2 flex min-h-[44px] items-center rounded-xl border border-border-warm bg-cream px-3 focus-within:border-brown focus-within:ring-2 focus-within:ring-brown">
                        <span className="mr-1.5 shrink-0 text-xs font-semibold text-muted">
                          Rp
                        </span>
                        <input
                          id="budgetPerBox"
                          type="number"
                          min={5000}
                          max={100000}
                          step={500}
                          value={budgetInput}
                          onChange={(e) => setBudgetInput(e.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-sm font-bold tabular-nums text-espresso focus:outline-none focus-visible:outline-none"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        Rp5.000 – Rp100.000 / box
                      </p>
                    </div>

                    {/* Jumlah Box */}
                    <div className="min-w-0 p-4 transition-colors focus-within:bg-cream-soft/60">
                      <label
                        htmlFor="boxCount"
                        className="block text-xs font-semibold text-espresso"
                      >
                        Jumlah Box
                      </label>
                      <div className="mt-2 flex min-h-[44px] items-center justify-between rounded-xl border border-border-warm bg-cream p-0.5 focus-within:border-brown focus-within:ring-2 focus-within:ring-brown">
                        <button
                          type="button"
                          onClick={() =>
                            setBoxCountInput((prev) =>
                              String(Math.max(minBoxOrder, (Number(prev) || minBoxOrder) - 5)),
                            )
                          }
                          aria-label="Kurangi jumlah box"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                        >
                          −
                        </button>
                        <input
                          id="boxCount"
                          type="number"
                          min={1}
                          max={1000}
                          value={boxCountInput}
                          onChange={(e) => setBoxCountInput(e.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-center text-sm font-bold tabular-nums text-espresso focus:outline-none focus-visible:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setBoxCountInput((prev) =>
                              String(Math.min(1000, (Number(prev) || 0) + 5)),
                            )
                          }
                          aria-label="Tambah jumlah box"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                        >
                          +
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        Min. {minBoxOrder} box (kelipatan bebas)
                      </p>
                    </div>

                    {/* Tanggal Ambil */}
                    <div className="min-w-0 p-4 transition-colors focus-within:bg-cream-soft/60">
                      <label
                        htmlFor="snackPickupDate"
                        className="block text-xs font-semibold text-espresso"
                      >
                        Tanggal Ambil (Min. H-3)
                      </label>
                      <div className="mt-2 flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border-warm bg-cream px-2.5 focus-within:border-brown focus-within:ring-2 focus-within:ring-brown">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-caramel-deep" />
                        <input
                          id="snackPickupDate"
                          type="date"
                          value={pickupDate}
                          onChange={(e) => setPickupDate(e.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-espresso focus:outline-none focus-visible:outline-none"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        Tercepat {formatIndonesianDate(earliestSnackBoxDate)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Validation Status Banner */}
                {isValid ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success-border bg-success-bg px-4 py-3 text-xs font-semibold text-success-text">
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-wa" />
                      <span>
                        Biaya {formatRupiah(costPerBox)}/box (incl. dus{" "}
                        {formatRupiah(packagingFee)}) sesuai target{" "}
                        {formatRupiah(parsedBudget)}
                        {remainingBudget !== null && remainingBudget > 0
                          ? ` (sisa ${formatRupiah(remainingBudget)}/box)`
                          : ""}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-success-text">
                      Validasi PO H-3 OK
                    </span>
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-dark"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <ul className="space-y-1 font-medium">
                        {validationErrors.map((msg) => (
                          <li key={msg}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Category Filter for Eligible Items */}
                <div className="flex flex-wrap items-center gap-2 pt-1" role="group" aria-label="Filter kategori isian snack box">
                  {itemCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={itemCategoryFilter === cat}
                      onClick={() => setItemCategoryFilter(cat)}
                      className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                        itemCategoryFilter === cat
                          ? "border-brown bg-brown text-white"
                          : "border-border-warm bg-white text-brown hover:bg-cream-soft"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Unified Eligible Snack Ledger */}
                <div className="overflow-hidden rounded-2xl border border-border-warm bg-white divide-y divide-border-warm">
                  {visibleItems.map((item) => {
                    const qty = selectedQtyMap[item.item_id] || 0;
                    const active = qty > 0;
                    return (
                      <div
                        key={item.item_id}
                        className={`flex flex-col gap-3 p-3.5 transition-colors sm:flex-row sm:items-center sm:px-5 sm:py-4 ${
                          active ? "bg-cream-soft/80" : "bg-white hover:bg-cream/50"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-3.5">
                          <ProductImage
                            src={item.image_url}
                            alt={item.name}
                            label={item.category}
                            className="h-14 w-14 shrink-0 sm:h-20 sm:w-24"
                            compact
                          />

                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-caramel-deep">
                              {item.category}
                            </p>
                            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-espresso sm:truncate sm:text-[15px]">
                              {item.name}
                            </h3>
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                              {item.description}
                            </p>
                            <p className="mt-1 hidden text-xs font-bold tabular-nums text-brown sm:block">
                              {formatRupiah(item.price_per_unit)}{" "}
                              <span className="font-normal text-muted">
                                / {item.unit_label || "pcs"}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
                          <p className="text-xs font-bold tabular-nums text-brown sm:hidden">
                            {formatRupiah(item.price_per_unit)}{" "}
                            <span className="font-normal text-muted">
                              / {item.unit_label || "pcs"}
                            </span>
                          </p>

                          <div className="inline-flex shrink-0 items-center rounded-xl border border-border-warm bg-cream p-0.5">
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.item_id, -1)}
                              disabled={qty === 0}
                              aria-label={`Kurangi ${item.name}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-bold tabular-nums text-espresso">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.item_id, 1)}
                              aria-label={`Tambah ${item.name}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-brown transition-colors hover:bg-cream-muted"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Sticky Ringkasan Paket Card */}
              <aside id="snackbox-summary" className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                <div className="rounded-2xl border border-border-warm bg-white p-5 sm:p-7">
                  <h2 className="text-xl font-bold text-espresso">
                    Ringkasan Paket
                  </h2>
                  <p className="mt-0.5 break-words text-xs text-muted">
                    {activePresetTitle}
                  </p>

                  {/* Selected Items per Box */}
                  <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
                    {selectedContents.length === 0 ? (
                      <p className="rounded-xl bg-cream px-3 py-2.5 text-xs text-muted">
                        Belum ada item dipilih. Tekan tombol <strong>+</strong>{" "}
                        pada daftar snack di samping.
                      </p>
                    ) : (
                      selectedContents.map((c) => (
                        <div
                          key={c.item_id}
                          className="flex items-start justify-between gap-2"
                        >
                          <span className="min-w-0 break-words text-muted">
                            {c.name} × {c.qtyPerBox}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-espresso">
                            {formatRupiah(c.unitPrice * c.qtyPerBox)}
                          </span>
                        </div>
                      ))
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 text-muted">
                        Dus Kemasan Snack Box
                      </span>
                      <span className="shrink-0 font-medium tabular-nums text-espresso">
                        {formatRupiah(packagingFee)}
                      </span>
                    </div>
                  </div>

                  <hr className="my-4 border-dashed border-border-warm" />

                  {/* Budget Progress Bar */}
                  {!Number.isNaN(parsedBudget) && parsedBudget > 0 && (
                    <div className="mb-3.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream-muted">
                        <div
                          className={`h-full rounded-full transition-all ${
                            costPerBox <= parsedBudget ? "bg-wa" : "bg-danger"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((costPerBox / parsedBudget) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-espresso">
                        Harga per Box (incl. dus)
                      </span>
                      <span className="font-semibold tabular-nums text-espresso">
                        {formatRupiah(costPerBox)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                      <span className="text-muted tabular-nums">
                        Budget Target (
                        {!Number.isNaN(parsedBudget) && parsedBudget > 0
                          ? formatRupiah(parsedBudget)
                          : "-"}
                        )
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          remainingBudget !== null && remainingBudget >= 0
                            ? "text-success-text"
                            : "text-danger"
                        }`}
                      >
                        {remainingBudget === null
                          ? "-"
                          : remainingBudget >= 0
                            ? `Sesuai (Sisa ${formatRupiah(remainingBudget)})`
                            : `Lebih ${formatRupiah(Math.abs(remainingBudget))}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted">Jumlah Pesanan</span>
                      <span className="font-semibold tabular-nums text-espresso">
                        {safeBoxCount} box
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted">Pengambilan</span>
                      <span className="font-semibold text-espresso">
                        {formatIndonesianDate(pickupDate)} (H-3)
                      </span>
                    </div>
                  </div>

                  <hr className="my-4 border-dashed border-border-warm" />

                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-espresso">
                      Total Estimasi
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums text-brown">
                      {formatRupiah(totalEstimasi)}
                    </span>
                  </div>

                  {/* DP 50% Notice Row */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-soft px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-brown">
                      DP 50% (Wajib jika ≥ Rp1.000.000)
                    </span>
                    <span className="font-bold tabular-nums text-brown">
                      {dpAmount > 0 ? formatRupiah(dpAmount) : "Belum wajib"}
                    </span>
                  </div>

                  {directError && (
                    <div
                      role="alert"
                      className="mt-3 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-dark"
                    >
                      {directError}
                    </div>
                  )}

                  {directReceipt && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-3 rounded-xl border border-success-border bg-success-bg p-3.5 text-xs text-success-text"
                    >
                      <p className="font-bold">
                        Pesanan tercatat! No. Ref: {directReceipt.order_code}
                      </p>
                      <a
                        href={directReceipt.whatsapp_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 font-semibold underline"
                      >
                        <span>Buka Chat WhatsApp Admin</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}

                  {/* CTAs */}
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      disabled={!isValid}
                      onClick={handleAddToCart}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brown px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>Tambah ke Rincian Pesanan</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isValid || submittingDirect}
                      onClick={handleDirectOrderWhatsapp}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brown bg-white px-4 py-2.5 text-xs font-semibold text-brown transition-colors hover:bg-cream-soft disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {submittingDirect ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                      <span>
                        {submittingDirect
                          ? "Memproses pesanan..."
                          : "Pesan Paket via WhatsApp"}
                      </span>
                    </button>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    Aturan resmi DimoDali: minimal {minBoxOrder} box, PO minimal
                    H-3, dan wajib DP 50% jika total transaksi ≥ Rp1.000.000.
                    Ingin gabung dengan roti/cake satuan?{" "}
                    <Link
                      to="/rincian-pesanan"
                      className="font-semibold text-brown underline"
                    >
                      Buka Rincian Pesanan
                    </Link>
                    .
                  </p>
                </div>
              </aside>
            </div>

            {/* Mobile Quick Summary Strip */}
            <div className="sticky bottom-3 z-30 mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border-warm bg-white/95 px-4 py-3 shadow-md backdrop-blur lg:hidden">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">
                  Estimasi per box ({safeBoxCount} box)
                </p>
                <p className="text-sm font-bold tabular-nums text-brown">
                  {formatRupiah(costPerBox)} / box
                </p>
              </div>
              <a
                href="#snackbox-summary"
                className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl bg-brown px-4 py-2 text-xs font-semibold text-white hover:bg-brown-dark"
              >
                Lihat Ringkasan
              </a>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
