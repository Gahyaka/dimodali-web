const rawWaNumber =
  import.meta.env.VITE_UMKM_WA_NUMBER || "6285235234052";
const digitsOnly = String(rawWaNumber).replace(/\D/g, "");
const cleanWaNumber = digitsOnly.startsWith("0")
  ? `62${digitsOnly.slice(1)}`
  : digitsOnly;

function formatDisplayPhone(num) {
  if (num.startsWith("62")) {
    const rest = num.slice(2);
    return `+62 ${rest.replace(/^(\d{3})(\d{4})(\d+)$/, "$1-$2-$3")}`;
  }
  return num;
}

export const STORE = {
  name: "Toko Roti DimoDali",
  shortName: "DimoDali",
  tagline: "Bakery & Snack Box",
  estYear: "2020",
  address:
    "Sidomulyo, Sendangrejo, Kec. Minggir, Kabupaten Sleman, Daerah Istimewa Yogyakarta",
  shortAddress: "Sidomulyo, Sendangrejo, Kec. Minggir, Kab. Sleman, DIY",
  operatingHours: "07.00 – 19.00 WIB",
  mapsUrl: "https://maps.app.goo.gl/4z3buDS4FJ5o3escA",
  instagramHandle: "@dimodalibakery",
  instagramUrl: "https://www.instagram.com/dimodalibakery/",
  waNumber: cleanWaNumber,
  displayWa: formatDisplayPhone(cleanWaNumber),
  logoUrl: "/images/brand/logo-dimodali.webp",
  heroPhotoUrl: "/images/brand/store-hero.webp",
  locationPhotoUrl: "/images/brand/store-location.webp",
  streamlitUrl: import.meta.env.VITE_STREAMLIT_URL || "",
};

export function waLink(
  text = "Halo Admin Toko Roti DimoDali, saya ingin bertanya mengenai informasi menu dan pemesanan.",
) {
  return `https://wa.me/${STORE.waNumber}?text=${encodeURIComponent(text)}`;
}

export function isStoreOpenWib() {
  try {
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(new Date());
    const hour = Number(hourStr);
    return hour >= 7 && hour < 19;
  } catch {
    return true;
  }
}
