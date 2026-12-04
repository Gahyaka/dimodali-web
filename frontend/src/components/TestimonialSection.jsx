import { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
} from "lucide-react";
import { useCart } from "../context/useCart";
import {
  fetchReviews,
  getApiErrorMessage,
  submitReview,
} from "../services/api";

function formatReviewTime(isoDate) {
  if (!isoDate) return "";
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) return "";

  const diffMs = Date.now() - created.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Baru saja";
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(created);
}

function SentimentBadge({ label }) {
  if (label === "positif") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
        <span className="h-2 w-2 rounded-full bg-wa" />
        <span>Positif · AI</span>
      </span>
    );
  }

  if (label === "negatif") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-danger-border bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-dark">
        <span className="h-2 w-2 rounded-full bg-danger" />
        <span>Negatif · AI</span>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-warm bg-cream-soft px-2.5 py-1 text-xs font-medium text-muted">
      <span className="h-2 w-2 rounded-full bg-caramel-deep/60" />
      <span>Menunggu Klasifikasi AI</span>
    </span>
  );
}

const DEFAULT_SUMMARY = {
  total_reviews: 0,
  positive_count: 0,
  negative_count: 0,
  unclassified_count: 0,
  positive_percentage: 0,
};

export default function TestimonialSection() {
  const { showToast } = useCart();

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [customerName, setCustomerName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchReviews({ sentiment: sentimentFilter, page, limit: 6 })
      .then((data) => {
        if (cancelled) return;
        setSummary(data?.summary || DEFAULT_SUMMARY);
        setTotalPages(data?.pagination?.total_pages || 1);
        setReviews((prev) =>
          page === 1
            ? data?.reviews || []
            : [...prev, ...(data?.reviews || [])],
        );
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Gagal memuat ulasan pelanggan."));
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sentimentFilter, page, reloadTick]);

  const handleFilterChange = (nextFilter) => {
    if (nextFilter === sentimentFilter) return;
    setLoading(true);
    setError("");
    setPage(1);
    setSentimentFilter(nextFilter);
  };

  const handleLoadMore = () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setPage((prev) => prev + 1);
  };

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setPage(1);
    setReloadTick((t) => t + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedReview = reviewText.trim();
    const trimmedName = customerName.trim();

    if (trimmedReview.length < 10) {
      setFormError("Ulasan minimal 10 karakter agar bisa diklasifikasikan.");
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const result = await submitReview({
        customer_name: trimmedName || undefined,
        review_text: trimmedReview,
      });

      const newReview = result?.review;
      const nextSummary = result?.summary;

      if (nextSummary) {
        setSummary(nextSummary);
      }

      const matchesFilter =
        sentimentFilter === "all" ||
        newReview?.sentiment_label === sentimentFilter;

      if (newReview && matchesFilter) {
        setReviews((prev) => [newReview, ...prev]);
      }

      setCustomerName("");
      setReviewText("");

      if (newReview?.sentiment_label === "positif") {
        showToast("Terima kasih! Ulasan kamu tersimpan (Sentimen AI: Positif).");
      } else if (newReview?.sentiment_label === "negatif") {
        showToast("Terima kasih atas masukannya! Ulasan sudah tercatat.");
      } else {
        showToast("Ulasan berhasil disimpan dan akan segera dianalisis AI.");
      }
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          "Gagal mengirim ulasan. Pastikan server backend aktif.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filterOptions = [
    {
      key: "all",
      label: `Semua (${summary.total_reviews})`,
    },
    {
      key: "positif",
      label: `Positif (${summary.positive_count})`,
    },
    {
      key: "negatif",
      label: `Negatif (${summary.negative_count})`,
    },
  ];

  return (
    <section
      id="testimoni"
      aria-labelledby="testimonial-heading"
      className="border-y border-border-warm/60 bg-[#F7EBDB] py-12 lg:py-16"
    >
      <div className="mx-auto max-w-[1312px] px-4 sm:px-6 lg:px-8">
        {/* Header & Ringkasan Angka Singkat */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <h2
              id="testimonial-heading"
              className="text-2xl font-bold text-[#2B2219] sm:text-3xl"
            >
              Testimoni Pelanggan
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              Ulasan toko secara keseluruhan dari pelanggan DimoDali —
              diklasifikasikan otomatis oleh AI Sentimen.
            </p>
          </div>

          <div
            aria-label="Ringkasan sentimen ulasan"
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-success-border bg-success-bg px-4 py-2 text-xs font-bold tabular-nums text-success-text sm:text-sm">
              <span className="h-2.5 w-2.5 rounded-full bg-wa" />
              <span>
                {summary.positive_count} Ulasan Positif
                {summary.positive_count + summary.negative_count > 0
                  ? ` (${summary.positive_percentage}%)`
                  : ""}
              </span>
            </div>

            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-danger-border bg-danger-bg px-4 py-2 text-xs font-semibold tabular-nums text-danger-dark sm:text-sm">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" />
              <span>{summary.negative_count} Ulasan Negatif</span>
            </div>
          </div>
        </div>

        {/* Grid 2 Kolom: Daftar Ulasan + Form Tulis Ulasan */}
        <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* Kolom Kiri: Filter + Kartu Komentar */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <div
              role="group"
              aria-label="Filter sentimen ulasan"
              className="flex flex-wrap items-center gap-2"
            >
              {filterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={sentimentFilter === opt.key}
                  onClick={() => handleFilterChange(opt.key)}
                  className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                    sentimentFilter === opt.key
                      ? "border-brown bg-brown text-white"
                      : "border-border-warm bg-white text-brown hover:bg-cream-soft"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Loading State */}
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center rounded-2xl border border-border-warm bg-white py-12 text-center"
              >
                <Loader2 className="h-6 w-6 animate-spin text-caramel-deep" />
                <p className="mt-2.5 text-xs font-medium text-brown">
                  Memuat ulasan pelanggan...
                </p>
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-2xl border border-danger-border bg-danger-bg px-5 py-8 text-center"
              >
                <AlertCircle className="h-7 w-7 text-danger" />
                <p className="mt-2 text-sm font-bold text-espresso">{error}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brown px-4 py-2 text-xs font-semibold text-white hover:bg-brown-dark"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Coba Muat Ulang</span>
                </button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && reviews.length === 0 && (
              <div className="rounded-2xl border border-border-warm bg-white px-5 py-10 text-center">
                <p className="text-sm font-semibold text-espresso">
                  Belum ada ulasan pada kategori ini.
                </p>
                <p className="mt-1 text-xs text-muted">
                  Jadilah pelanggan pertama yang membagikan pengalaman di Toko
                  Roti DimoDali!
                </p>
              </div>
            )}

            {/* Daftar Kartu Ulasan */}
            {!loading && !error && reviews.length > 0 && (
              <div className="space-y-3.5">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-2xl border border-border-warm bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-espresso">
                          {rev.customer_name || "Pelanggan DimoDali"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatReviewTime(rev.created_at)}
                        </p>
                      </div>
                      <SentimentBadge label={rev.sentiment_label} />
                    </div>

                    <p className="mt-3 break-words text-sm leading-relaxed text-espresso">
                      {rev.review_text}
                    </p>
                  </article>
                ))}

                {page < totalPages && (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border-warm bg-white px-4 py-2.5 text-xs font-semibold text-brown transition-colors hover:bg-cream-soft disabled:opacity-50"
                    >
                      {loadingMore && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>
                        {loadingMore
                          ? "Memuat ulasan lainnya..."
                          : "Muat Ulasan Lainnya"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Form Tulis Ulasan Baru */}
          <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-border-warm bg-white p-5 sm:p-6"
            >
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 shrink-0 text-caramel-deep" />
                <h3 className="font-display text-xl font-bold text-espresso">
                  Tulis Ulasan Kamu
                </h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Ceritakan pengalamanmu di Toko Roti DimoDali. Ulasan tersimpan ke
                database dan diklasifikasikan oleh AI Sentimen.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="reviewCustomerName"
                    className="block text-xs font-semibold text-espresso"
                  >
                    Nama (Opsional)
                  </label>
                  <input
                    id="reviewCustomerName"
                    type="text"
                    maxLength={60}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Misal: Bu Rina (kosongkan jika anonim)"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border-warm bg-cream px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted focus:border-brown focus:ring-2 focus:ring-brown focus-visible:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reviewCommentText"
                    className="block text-xs font-semibold text-espresso"
                  >
                    Ulasan Toko
                  </label>
                  <textarea
                    id="reviewCommentText"
                    rows={4}
                    minLength={10}
                    maxLength={1000}
                    required
                    value={reviewText}
                    onChange={(e) => {
                      setReviewText(e.target.value);
                      if (formError) setFormError("");
                    }}
                    placeholder="Tulis pendapatmu tentang rasa roti, snack box, atau pelayanan DimoDali..."
                    className="mt-1.5 w-full rounded-xl border border-border-warm bg-cream px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted focus:border-brown focus:ring-2 focus:ring-brown focus-visible:outline-none"
                  />
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>Min. 10 karakter · Tersimpan ke Supabase</span>
                    <span className="tabular-nums">
                      {reviewText.length}/1000
                    </span>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-dark"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brown px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>
                    {submitting
                      ? "Mengirim & Menganalisis..."
                      : "Kirim Ulasan"}
                  </span>
                </button>

                <p className="text-xs leading-relaxed text-muted">
                  Label <strong>Positif</strong> / <strong>Negatif</strong>{" "}
                  diberikan otomatis oleh model AI Sentimen DimoDali setelah
                  ulasan dikirim.
                </p>
              </div>
            </form>
          </aside>
        </div>
      </div>
    </section>
  );
}
