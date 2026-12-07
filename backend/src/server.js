require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const prisma = require("./lib/prisma");
const { sendSuccess, sendError } = require("./utils/response");
const { startAiKeepAlive } = require("./services/aiClient");
const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");
const chatRouter = require("./routes/chat");
const authRouter = require("./routes/auth");
const reviewsRouter = require("./routes/reviews");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

// Security & middleware dasar
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Izinkan request tanpa Origin (mis. Postman, curl, health check server)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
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

// Routes Katalog & Checkout Orders
app.use("/api/v1/products", productsRouter);
app.use("/api/v1/orders", ordersRouter);

// Routes Chatbot AI, Ulasan Sentimen & Autentikasi Owner
app.use("/api/v1/chat", chatRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/reviews", reviewsRouter);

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
  startAiKeepAlive();
});
