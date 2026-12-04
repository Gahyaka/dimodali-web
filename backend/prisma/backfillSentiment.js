require("dotenv").config();
const prisma = require("../src/lib/prisma");
const { classifyReviewSentiment } = require("../src/services/aiClient");

async function main() {
  const pendingReviews = await prisma.storeReview.findMany({
    where: { sentiment_label: null, is_visible: true },
    orderBy: { created_at: "asc" },
  });

  if (pendingReviews.length === 0) {
    console.log("Tidak ada ulasan dengan sentiment_label null.");
    return;
  }

  console.log(`Memproses ${pendingReviews.length} ulasan tertunda...`);
  let updated = 0;

  for (const rev of pendingReviews) {
    const result = await classifyReviewSentiment(rev.review_text);
    if (!result) continue;

    await prisma.storeReview.update({
      where: { id: rev.id },
      data: {
        sentiment_label: result.sentiment,
        sentiment_confidence: result.confidence,
        sentiment_probabilities: result.probabilities,
      },
    });
    updated += 1;
  }

  console.log(
    `Selesai. Berhasil mengklasifikasikan ${updated}/${pendingReviews.length} ulasan.`,
  );
}

main()
  .catch((err) => {
    console.error("Backfill error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
