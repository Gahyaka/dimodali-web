import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(
  err,
  fallback = "Terjadi kesalahan. Silakan coba lagi.",
) {
  if (err?.response?.data?.error?.message) {
    return err.response.data.error.message;
  }
  if (err?.code === "ECONNABORTED") {
    return "Koneksi ke server terlalu lama (timeout). Silakan coba lagi.";
  }
  if (err?.message === "Network Error") {
    return "Tidak dapat terhubung ke server backend. Pastikan server Express berjalan.";
  }
  return fallback;
}

export async function fetchProducts(params = {}) {
  const response = await apiClient.get("/products", { params });
  return response.data.data;
}

export async function fetchSnackboxRecommendations() {
  const response = await apiClient.get("/products/recommendations");
  return response.data.data;
}

export async function createOrder(payload) {
  const response = await apiClient.post("/orders", payload);
  return response.data.data;
}

export async function postChatMessage(payload) {
  // Timeout 35 detik untuk mengakomodasi batas 30 detik cold start FastAPI di Render
  const response = await apiClient.post("/chat", payload, { timeout: 35000 });
  return response.data.data;
}

export async function loginOwner(payload) {
  const response = await apiClient.post("/auth/login", payload);
  return response.data.data;
}

export async function fetchOwnerMe(token) {
  const response = await apiClient.get("/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.data;
}

export async function fetchReviews(params = {}) {
  const response = await apiClient.get("/reviews", { params });
  return response.data.data;
}

export async function submitReview(payload) {
  // Timeout 35 detik agar sinkron dengan batas 30 detik cold start FastAPI di Render
  const response = await apiClient.post("/reviews", payload, { timeout: 35000 });
  return response.data.data;
}
