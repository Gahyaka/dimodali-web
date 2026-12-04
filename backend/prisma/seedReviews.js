require("dotenv").config();
const prisma = require("../src/lib/prisma");

const SAMPLE_REVIEWS = [
  {
    customer_name: "Bu Rina · Minggir, Sleman",
    review_text:
      "Roti manis sama bolen pisangnya lembut banget, kemarin pesan 40 snack box buat pengajian datang tepat waktu dan masih hangat. Pasti pesan lagi!",
    sentiment_label: "positif",
    sentiment_confidence: 0.96,
    sentiment_probabilities: { positif: 0.96, negatif: 0.04 },
    source: "SEED_DATASET",
  },
  {
    customer_name: "Mas Aditya · Godean",
    review_text:
      "Karipap ayam dan sus fla kejunya favorit keluarga. Harga ramah di kantong tapi rasa dan kemasannya rapi seperti bakery premium.",
    sentiment_label: "positif",
    sentiment_confidence: 0.94,
    sentiment_probabilities: { positif: 0.94, negatif: 0.06 },
    source: "SEED_DATASET",
  },
  {
    customer_name: "Mbak Sari · Seyegan",
    review_text:
      "Rotinya enak, cuma kemarin waktu ambil sore antrean agak lama dan varian roti abon sudah habis duluan.",
    sentiment_label: "negatif",
    sentiment_confidence: 0.87,
    sentiment_probabilities: { positif: 0.13, negatif: 0.87 },
    source: "SEED_DATASET",
  },
  {
    customer_name: "Pak Hendra · Sleman",
    review_text:
      "Pesan 50 box untuk rapat kantor, isian rapi dan semua rekan kerja suka rasanya.",
    sentiment_label: "positif",
    sentiment_confidence: 0.95,
    sentiment_probabilities: { positif: 0.95, negatif: 0.05 },
    source: "SEED_DATASET",
  },
];

async function main() {
  const existingCount = await prisma.storeReview.count();
  if (existingCount > 0) {
    console.log(
      `Tabel store_reviews sudah memiliki ${existingCount} data. Skip seeding.`,
    );
    return;
  }

  await prisma.storeReview.createMany({ data: SAMPLE_REVIEWS });
  console.log(`Berhasil memasukkan ${SAMPLE_REVIEWS.length} ulasan awal.`);
}

main()
  .catch((err) => {
    console.error("Gagal seed reviews:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
