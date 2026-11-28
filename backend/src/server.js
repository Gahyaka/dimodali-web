require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const prisma = require("./lib/prisma");
const { sendSuccess, sendError } = require("./utils/response");
const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");

const app = express();
const PORT = process.env.PORT || 5000;

// Security & middleware dasar
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "OPTIONS"],
  }),
);
app.use(express.json({ limit: "100kb" }));

// Rate limiter umum untuk mencegah spam request
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 menit
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    sendError(
      res,
      429,
      "RATE_LIMIT_EXCEEDED",
      "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
    ),
});
app.use("/api/v1", apiLimiter);

// Health check (termasuk cek koneksi Supabase)
app.get("/api/v1/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, 200, "Backend Express is healthy", {
      status: "UP",
      database: "CONNECTED",
    });
  } catch (error) {
    return sendError(
      res,
      503,
      "DATABASE_UNAVAILABLE",
      "Koneksi database bermasalah.",
    );
  }
});

// Routes milikmu (Katalog & Checkout Orders)
app.use("/api/v1/products", productsRouter);
app.use("/api/v1/orders", ordersRouter);

// TODO (Rekan FS): mount '/api/v1/chat' & '/api/v1/auth' di sini nanti

// 404 Handler (Express 5 compatible: tanpa '*')
app.use((req, res) => {
  return sendError(
    res,
    404,
    "ROUTE_NOT_FOUND",
    `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  );
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("[Server Error]", err);

  // Format JSON pada request body tidak valid
  if (err.type === "entity.parse.failed") {
    return sendError(
      res,
      400,
      "INVALID_JSON",
      "Format JSON pada request body tidak valid.",
    );
  }

  // Error layanan katalog
  if (err.code === "CATALOG_UNAVAILABLE") {
    return sendError(res, 500, err.code, err.message);
  }

  // Koneksi database Supabase putus / timeout
  if (
    err.name === "PrismaClientInitializationError" ||
    (err.name === "PrismaClientKnownRequestError" &&
      ["P1001", "P1002", "P2024"].includes(err.code))
  ) {
    return sendError(
      res,
      503,
      "DATABASE_UNAVAILABLE",
      "Server database sedang tidak dapat dijangkau. Silakan coba lagi atau lanjutkan pemesanan langsung melalui WhatsApp admin.",
    );
  }

  return sendError(
    res,
    err.status || 500,
    "INTERNAL_SERVER_ERROR",
    "Terjadi kesalahan internal pada server.",
  );
});

app.listen(PORT, () => {
  console.log(`DimoDali backend running on http://localhost:${PORT}/api/v1`);
});
