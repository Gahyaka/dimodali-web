import { useEffect, useState } from "react";
import { ExternalLink, LineChart, Loader2, LogOut } from "lucide-react";
import { STORE } from "../config/store";
import { fetchOwnerMe } from "../services/api";
import { clearOwnerSession, getOwnerSession } from "../utils/ownerAuth";
import LoginPage from "./LoginPage";

export default function OwnerDashboardPage() {
  const [session, setSession] = useState(() => getOwnerSession());
  const [verifying, setVerifying] = useState(() =>
    Boolean(getOwnerSession()?.token),
  );

  useEffect(() => {
    if (!session?.token) return undefined;
    let active = true;

    fetchOwnerMe(session.token)
      .then((res) => {
        if (!active) return;
        if (res?.owner) {
          setSession((prev) => (prev ? { ...prev, owner: res.owner } : prev));
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 401) {
          clearOwnerSession();
          setSession(null);
        }
      })
      .finally(() => {
        if (active) {
          setVerifying(false);
        }
      });

    return () => {
      active = false;
    };
  }, [session?.token]);

  // Jika belum login, tampilkan gerbang Login Pemilik langsung di /dashboardanalitik
  if (!session?.token) {
    return (
      <LoginPage
        onLoginSuccess={(authData) => {
          setSession({
            token: authData.token,
            owner: authData.owner,
            expiresAt: authData.expires_at,
          });
          setVerifying(false);
        }}
      />
    );
  }

  const handleLogout = () => {
    clearOwnerSession();
    setSession(null);
  };

  const rawStreamlitUrl = (STORE.streamlitUrl || "").trim();
  const embedStreamlitUrl = rawStreamlitUrl
    ? rawStreamlitUrl.includes("embed=true")
      ? rawStreamlitUrl
      : `${rawStreamlitUrl}${rawStreamlitUrl.includes("?") ? "&" : "?"}embed=true`
    : "";

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8EE] text-espresso">
      {/* Top Bar Khusus Owner (Terpisah dari Navigasi Publik) */}
      <header className="border-b border-border-warm bg-[#382720] px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={STORE.logoUrl}
              alt="Logo Toko Roti DimoDali"
              className="h-9 w-9 rounded-full border border-white/15 object-cover"
            />
            <div>
              <h1 className="font-sans text-sm font-bold text-white sm:text-base">
                Dashboard Analitik Owner — {STORE.name}
              </h1>
              <p className="text-[11px] text-[#C7B3A3]">
                Akses: {session.owner?.name || session.owner?.email || "Pemilik Toko"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rawStreamlitUrl && (
              <a
                href={rawStreamlitUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>Buka Streamlit Penuh</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFE7D6] px-3 py-1.5 text-xs font-bold text-[#382720] transition-colors hover:bg-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Area Utama: Embed Streamlit Tim Data Science */}
      <div className="flex flex-1 flex-col">
        {verifying ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-muted">
            <Loader2 className="h-7 w-7 animate-spin text-caramel-deep" />
            <p className="mt-3 text-sm font-medium">
              Memverifikasi sesi pemilik...
            </p>
          </div>
        ) : embedStreamlitUrl ? (
          <iframe
            src={embedStreamlitUrl}
            title="Dasbor Analitik Penjualan Streamlit — Tim Data Science"
            className="min-h-[calc(100vh-64px)] w-full flex-1 border-0 bg-white"
          />
        ) : (
          <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE7D6] text-[#8A4B22]">
              <LineChart className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#2B2219]">
              Menunggu Tautan Dasbor Streamlit
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Autentikasi Login Owner berhasil! Halaman khusus{" "}
              <code className="rounded bg-[#F7EBDB] px-1.5 py-0.5 font-mono text-xs text-brown">
                /dashboardanalitik
              </code>{" "}
              ini siap menampilkan Dasbor Analitik Penjualan buatan{" "}
              <strong>Tim Data Science</strong> begitu variabel{" "}
              <code className="rounded bg-[#F7EBDB] px-1.5 py-0.5 font-mono text-xs text-brown">
                VITE_STREAMLIT_URL
              </code>{" "}
              diisi pada{" "}
              <code className="rounded bg-[#F7EBDB] px-1.5 py-0.5 font-mono text-xs text-brown">
                frontend/.env
              </code>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
