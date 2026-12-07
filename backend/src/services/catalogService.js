const fs = require("fs");
const path = require("path");

const CATALOG_PATH = path.join(__dirname, "../../menu_catalog.json");
const FRONTEND_PUBLIC_DIR = path.join(__dirname, "../../../frontend/public");
const DS_RECOMMENDATIONS_PATH = path.join(
  __dirname,
  "../../data/snackbox_recommendations.json",
);

function resolveLocalImagePath(imageLocalPath) {
  if (!imageLocalPath || typeof imageLocalPath !== "string") return "";
  // Jika monorepo (folder frontend/public tersedia), pastikan filenya benar-benar ada di disk
  if (fs.existsSync(FRONTEND_PUBLIC_DIR)) {
    const cleanRel = imageLocalPath.replace(/^\/+/, "");
    const absPath = path.join(FRONTEND_PUBLIC_DIR, cleanRel);
    return fs.existsSync(absPath) ? imageLocalPath : "";
  }
  // Pada container backend-only (mis. Railway), teruskan path lokal dan andalkan fallback Drive di frontend
  return imageLocalPath;
}

function formatDriveImageUrl(driveUrl) {
  if (!driveUrl || typeof driveUrl !== "string") return "";
  const match = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w800`;
  }
  return driveUrl;
}

function loadCatalogData() {
  try {
    const raw = fs.readFileSync(CATALOG_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    const catalog = Array.isArray(parsed) ? parsed : parsed.catalog;

    if (!Array.isArray(catalog)) {
      throw new Error("Struktur catalog pada menu_catalog.json tidak valid.");
    }

    const normalizedCatalog = catalog.map((item) => {
      const localUrl = resolveLocalImagePath(item.image_local_path);
      const driveUrl = formatDriveImageUrl(item.photo_drive_url) || "";
      return {
        ...item,
        image_url: localUrl || driveUrl || "",
        fallback_image_url: localUrl && driveUrl ? driveUrl : "",
      };
    });

    return {
      store_name: parsed.store_name || "Toko Roti DimoDali",
      currency: parsed.currency || "IDR",
      version: parsed.version || "1.2",
      last_updated: parsed.last_updated || null,
      store_info: parsed.store_info || {},
      catalog: normalizedCatalog,
      order_rules: parsed.order_rules || {},
    };
  } catch (err) {
    const error = new Error("Data katalog menu gagal dimuat.");
    error.status = 500;
    error.code = "CATALOG_UNAVAILABLE";
    throw error;
  }
}

function getAllProducts() {
  return loadCatalogData().catalog;
}

function getOrderRules() {
  return loadCatalogData().order_rules;
}

function getProductMap() {
  const products = getAllProducts();
  return new Map(products.map((item) => [item.item_id, item]));
}

function getSnackboxRecommendations() {
  try {
    const raw = fs.readFileSync(DS_RECOMMENDATIONS_PATH, "utf-8");
    const recs = JSON.parse(raw);
    const { order_rules: orderRules } = loadCatalogData();
    const productMap = getProductMap();
    const packagingFee = orderRules?.snack_box?.box_packaging_fee ?? 1000;

    return {
      source: "temporary_catalog_curation",
      degraded: false,
      packaging_fee_per_box: packagingFee,
      min_box_order: orderRules?.snack_box?.min_order ?? 20,
      min_po_days: 3,
      recommendations: recs.map((rec) => {
        const items = (rec.item_ids || [])
          .map((id) => productMap.get(id))
          .filter(Boolean);
        const itemsSubtotal = items.reduce(
          (sum, item) => sum + item.price_per_unit,
          0,
        );
        const totalPerBox =
          itemsSubtotal > 0
            ? itemsSubtotal + (rec.includes_packaging ? packagingFee : 0)
            : rec.estimated_price_per_box;

        return {
          package_id: rec.package_id,
          title: rec.title,
          reason: rec.reason,
          category_tag: rec.category_tag || "Rekomendasi",
          packaging_fee: rec.includes_packaging ? packagingFee : 0,
          price_per_box: totalPerBox,
          items,
        };
      }),
    };
  } catch (err) {
    return {
      source: "fallback_default",
      degraded: true,
      warning: "Rekomendasi paket analitik Data Science sedang tidak tersedia.",
      recommendations: [],
    };
  }
}

module.exports = {
  loadCatalogData,
  getAllProducts,
  getOrderRules,
  getProductMap,
  getSnackboxRecommendations,
};
