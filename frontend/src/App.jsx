import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import { CartProvider } from "./context/CartContext";
import ChatAiPage from "./pages/ChatAiPage";
import HomePage from "./pages/HomePage";
import MenuPage from "./pages/MenuPage";
import RincianPesananPage from "./pages/RincianPesananPage";
import SnackBoxPage from "./pages/SnackBoxPage";

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col overflow-x-clip bg-cream text-espresso">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brown focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
          >
            Lewati ke konten utama
          </a>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/snack-box" element={<SnackBoxPage />} />
              <Route path="/rincian-pesanan" element={<RincianPesananPage />} />
              <Route path="/chat-ai" element={<ChatAiPage />} />
              <Route path="*" element={<Navigate to="/menu" replace />} />
            </Routes>
          </main>
          <Footer />
          <Toast />
        </div>
      </BrowserRouter>
    </CartProvider>
  );
}
