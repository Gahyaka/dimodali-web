const express = require("express");
const { z } = require("zod");
const {
  getOwnerCredentials,
  isOwnerAuthConfigured,
  safeCompare,
  signOwnerToken,
  requireOwnerAuth,
} = require("../middleware/ownerAuth");
const { sendSuccess, sendError } = require("../utils/response");

const router = express.Router();

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email atau username pemilik wajib diisi.")
    .max(120),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .max(120),
  remember: z.boolean().optional().default(false),
});

// POST /api/v1/auth/login
router.post("/login", (req, res) => {
  if (!isOwnerAuthConfigured()) {
    return sendError(
      res,
      503,
      "OWNER_AUTH_NOT_CONFIGURED",
      "Autentikasi portal pemilik belum dikonfigurasi pada server.",
    );
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Format email/username atau kata sandi tidak valid.",
      parsed.error.flatten(),
    );
  }

  const { identifier, password, remember } = parsed.data;
  const creds = getOwnerCredentials();
  const normalizedId = identifier.toLowerCase();

  const isUserMatch =
    (Boolean(creds.email) && safeCompare(normalizedId, creds.email)) ||
    (Boolean(creds.username) && safeCompare(normalizedId, creds.username));

  const isPasswordMatch = safeCompare(password, creds.password);

  if (!isUserMatch || !isPasswordMatch) {
    return sendError(
      res,
      401,
      "INVALID_CREDENTIALS",
      "Email/username atau kata sandi pemilik tidak sesuai.",
    );
  }

  const ttlMs = remember ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const exp = Date.now() + ttlMs;
  const ownerProfile = {
    email: creds.email,
    username: creds.username,
    name: creds.name,
    role: "owner",
  };

  const token = signOwnerToken({
    ...ownerProfile,
    iat: Date.now(),
    exp,
  });

  return sendSuccess(res, 200, "Login pemilik berhasil", {
    token,
    expires_at: new Date(exp).toISOString(),
    owner: ownerProfile,
  });
});

// GET /api/v1/auth/me
router.get("/me", requireOwnerAuth, (req, res) => {
  return sendSuccess(res, 200, "Sesi pemilik aktif", {
    owner: {
      email: req.owner.email,
      username: req.owner.username,
      name: req.owner.name,
      role: req.owner.role,
    },
    expires_at: new Date(req.owner.exp).toISOString(),
  });
});

module.exports = router;
