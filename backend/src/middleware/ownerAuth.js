const crypto = require("crypto");
const { sendError } = require("../utils/response");

function getAuthSecret() {
  return (
    process.env.AUTH_SECRET || "dimodali_owner_secret_asah_2026_fallback_key"
  );
}

function getOwnerCredentials() {
  return {
    email: (process.env.OWNER_EMAIL || "owner@dimodalibakery.id")
      .trim()
      .toLowerCase(),
    username: (process.env.OWNER_USERNAME || "ibuprasti").trim().toLowerCase(),
    password: process.env.OWNER_PASSWORD || "dimodali2026",
    name: process.env.OWNER_NAME || "Ibu Prasti (Pemilik Toko Roti DimoDali)",
  };
}

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signOwnerToken(payload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

function verifyOwnerToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }
  const [encodedPayload, providedSig] = token.split(".");
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");

  if (!safeCompare(providedSig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );
    if (!decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function requireOwnerAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return sendError(
      res,
      401,
      "UNAUTHORIZED_ACCESS",
      "Sesi login pemilik tidak ditemukan. Silakan masuk terlebih dahulu.",
    );
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyOwnerToken(token);
  if (!payload || payload.role !== "owner") {
    return sendError(
      res,
      401,
      "INVALID_OR_EXPIRED_TOKEN",
      "Sesi login pemilik telah berakhir atau tidak valid. Silakan login kembali.",
    );
  }

  req.owner = payload;
  return next();
}

module.exports = {
  getOwnerCredentials,
  safeCompare,
  signOwnerToken,
  verifyOwnerToken,
  requireOwnerAuth,
};
