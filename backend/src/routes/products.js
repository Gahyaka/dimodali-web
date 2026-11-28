const express = require("express");
const {
  loadCatalogData,
  getSnackboxRecommendations,
} = require("../services/catalogService");
const { sendSuccess, sendError } = require("../utils/response");

const router = express.Router();

// GET /api/v1/products
router.get("/", (req, res) => {
  const {
    category,
    search,
    tag,
    snackbox_eligible,
    snackbox_custom,
    best_seller,
    available_only,
    preorder_only,
  } = req.query;
  const { catalog, store_info: storeInfo, order_rules: orderRules } =
    loadCatalogData();
  const categories = [...new Set(catalog.map((p) => p.category))];

  let products = catalog;

  if (category && category !== "Semua" && category !== "Semua Produk") {
    const targetCategory = String(category).toLowerCase();
    products = products.filter(
      (p) => p.category.toLowerCase() === targetCategory,
    );
  }

  if (search) {
    const keyword = String(search).toLowerCase().trim();
    products = products.filter((p) => {
      const inName = p.name.toLowerCase().includes(keyword);
      const inDesc = (p.description || "").toLowerCase().includes(keyword);
      const inCategory = (p.category || "").toLowerCase().includes(keyword);
      const inVariants = Array.isArray(p.variants)
        ? p.variants.some((v) => v.toLowerCase().includes(keyword))
        : false;
      const inTags = Array.isArray(p.tags)
        ? p.tags.some((t) => t.toLowerCase().includes(keyword))
        : false;
      return inName || inDesc || inCategory || inVariants || inTags;
    });
  }

  if (tag) {
    const targetTag = String(tag).toLowerCase().trim();
    products = products.filter(
      (p) =>
        Array.isArray(p.tags) &&
        p.tags.some((t) => t.toLowerCase() === targetTag),
    );
  }

  if (snackbox_eligible === "true" || snackbox_custom === "true") {
    products = products.filter(
      (p) => p.is_snackbox_eligible && p.category !== "Paket Snack Box",
    );
  }

  if (best_seller === "true") {
    products = products.filter((p) => p.is_best_seller);
  }

  if (available_only === "true") {
    products = products.filter((p) => p.is_available !== false);
  }

  if (preorder_only === "true") {
    products = products.filter((p) => (p.po_days || 0) > 0);
  }

  return sendSuccess(res, 200, "Products fetched successfully", {
    total: products.length,
    categories,
    store_info: storeInfo,
    order_rules: orderRules,
    products,
  });
});

// GET /api/v1/products/recommendations
router.get("/recommendations", (req, res) => {
  const result = getSnackboxRecommendations();
  return sendSuccess(
    res,
    200,
    result.degraded
      ? "Rekomendasi Data Science sedang gangguan, menggunakan mode fallback."
      : "Rekomendasi snack box berhasil dimuat.",
    result,
  );
});

// GET /api/v1/products/:id
router.get("/:id", (req, res) => {
  const { catalog } = loadCatalogData();
  const product = catalog.find((p) => p.item_id === req.params.id);

  if (!product) {
    return sendError(res, 404, "PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
  }

  return sendSuccess(res, 200, "Product fetched successfully", { product });
});

module.exports = router;
