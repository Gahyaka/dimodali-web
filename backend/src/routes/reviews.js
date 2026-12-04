const express = require("express");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const prisma = require("../lib/prisma");
const { classifyReviewSentiment } = require("../services/aiClient");
const { sendSuccess, sendError } = require("../utils/response");

const router = express.Router();

const reviewQuerySchema = z.object({
  sentiment: z
    .enum(["all", "positif", "negatif", "unclassified"])
    .optional()
    .default("all"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(24).optional().default(6),
});

const createReviewSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .max(60, "Nama maksimal 60 karakter.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : "Pelanggan DimoDali")),
  review_text: z
    .string()
    .trim()
    .min(10, "Ulasan minimal 10 karakter agar informatif.")
    .max(1000, "Ulasan maksimal 1.000 karakter."),
});

// Rate limiter anti-spam khusus pengiriman ulasan baru (maks 5 ulasan / 15 menit / IP)
const reviewSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    sendError(
      res,
      429,
      "REVIEW_RATE_LIMIT_EXCEEDED",
      "Terlalu banyak ulasan dikirim dalam waktu singkat. Coba lagi dalam beberapa menit.",
    ),
});

async function getReviewSummary() {
  const grouped = await prisma.storeReview.groupBy({
    by: ["sentiment_label"],
    where: { is_visible: true },
    _count: { _all: true },
  });

  let positiveCount = 0;
  let negativeCount = 0;
  let unclassifiedCount = 0;

  for (const row of grouped) {
    const count = row._count?._all || 0;
    if (row.sentiment_label === "positif") {
      positiveCount += count;
    } else if (row.sentiment_label === "negatif") {
      negativeCount += count;
    } else {
      unclassifiedCount += count;
    }
  }

  const totalClassified = positiveCount + negativeCount;
  const totalReviews = totalClassified + unclassifiedCount;
  const positivePercentage =
    totalClassified > 0
      ? Math.round((positiveCount / totalClassified) * 100)
      : 0;

  return {
    total_reviews: totalReviews,
    positive_count: positiveCount,
    negative_count: negativeCount,
    unclassified_count: unclassifiedCount,
    positive_percentage: positivePercentage,
  };
}

// GET /api/v1/reviews?sentiment=all|positif|negatif|unclassified&page=1&limit=6
router.get("/", async (req, res, next) => {
  try {
    const parsed = reviewQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "Parameter query ulasan tidak valid.",
        parsed.error.flatten(),
      );
    }

    const { sentiment, page, limit } = parsed.data;
    const where = { is_visible: true };
    if (sentiment === "positif" || sentiment === "negatif") {
      where.sentiment_label = sentiment;
    } else if (sentiment === "unclassified") {
      where.sentiment_label = null;
    }

    const [totalItems, reviews, summary] = await Promise.all([
      prisma.storeReview.count({ where }),
      prisma.storeReview.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          customer_name: true,
          review_text: true,
          sentiment_label: true,
          sentiment_confidence: true,
          source: true,
          created_at: true,
        },
      }),
      getReviewSummary(),
    ]);

    return sendSuccess(res, 200, "Daftar ulasan toko berhasil diambil.", {
      summary,
      reviews,
      pagination: {
        page,
        limit,
        total_items: totalItems,
        total_pages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/reviews
router.post("/", reviewSubmitLimiter, async (req, res, next) => {
  try {
    const parsed = createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        parsed.error.issues?.[0]?.message || "Data ulasan tidak valid.",
        parsed.error.flatten(),
      );
    }

    const { customer_name, review_text } = parsed.data;

    // Panggil FastAPI AE (/sentiment/classify). Jika belum siap/offline, bernilai null.
    const sentimentResult = await classifyReviewSentiment(review_text);

    const created = await prisma.storeReview.create({
      data: {
        customer_name,
        review_text,
        sentiment_label: sentimentResult ? sentimentResult.sentiment : null,
        sentiment_confidence: sentimentResult ? sentimentResult.confidence : null,
        sentiment_probabilities: sentimentResult
          ? sentimentResult.probabilities
          : null,
        source: "WEB",
        is_visible: true,
      },
      select: {
        id: true,
        customer_name: true,
        review_text: true,
        sentiment_label: true,
        sentiment_confidence: true,
        source: true,
        created_at: true,
      },
    });

    const summary = await getReviewSummary();

    return sendSuccess(
      res,
      201,
      created.sentiment_label
        ? "Ulasan berhasil disimpan dan diklasifikasikan."
        : "Ulasan berhasil disimpan (menunggu klasifikasi AI).",
      {
        review: created,
        summary,
      },
    );
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
