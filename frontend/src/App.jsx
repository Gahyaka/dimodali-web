import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import AiBubble from "./components/ai/AiBubble";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import { CartProvider } from "./context/CartContext";
import ChatAiPage from "./pages/ChatAiPage";
import HomePage from "./pages/HomePage";
import MenuPage from "./pages/MenuPage";
import OwnerDashboardPage from "./pages/OwnerDashboardPage";
import RincianPesananPage from "./pages/RincianPesananPage";
import SnackBoxPage from "./pages/SnackBoxPage";

function AppShell() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  const isOwnerPortal =
    pathname === "/dashboardanalitik" ||
    pathname.startsWith("/dashboardanalitik/");

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-espresso">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brown focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>
      {!isOwnerPortal && <Navbar />}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Routes>
          {/* Rute Website Publik Pelanggan */}
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/snack-box" element={<SnackBoxPage />} />
          <Route path="/rincian-pesanan" element={<RincianPesananPage />} />
          <Route path="/chat-ai" element={<ChatAiPage />} />
          <Route path="/chat" element={<Navigate to="/chat-ai" replace />} />

          {/* Rute Terpisah Khusus Pemilik (Login + Embed Streamlit) */}
          <Route path="/dashboardanalitik" element={<OwnerDashboardPage />} />
          <Route
            path="/dashboardanalitik/*"
            element={<Navigate to="/dashboardanalitik" replace />}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isOwnerPortal && <Footer />}
      <AiBubble />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </CartProvider>
  );
}
