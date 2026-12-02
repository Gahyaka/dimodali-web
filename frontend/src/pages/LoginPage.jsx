import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { STORE } from "../config/store";
import { getApiErrorMessage, loginOwner } from "../services/api";
import { saveOwnerSession } from "../utils/ownerAuth";

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !password) {
      setErrorMsg("Email/username dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const data = await loginOwner({
        identifier: identifier.trim(),
        password,
        remember,
      });
      saveOwnerSession(data, remember);
      if (typeof onLoginSuccess === "function") {
        onLoginSuccess(data);
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(
          err,
          "Gagal masuk. Pastikan email/username dan kata sandi pemilik benar.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EE] text-espresso lg:grid lg:grid-cols-12">
      {/* Kolom Kiri: Branding Khusus Portal Analitik Owner */}
      <section className="flex flex-col justify-between bg-[#382720] px-6 py-10 text-white sm:px-12 lg:col-span-6 lg:px-16 lg:py-14">
        <div>
          <div className="inline-flex items-center gap-3.5">
            <img
              src={STORE.logoUrl}
              alt="Logo Toko Roti DimoDali"
              className="h-12 w-12 rounded-full border border-white/20 object-cover"
            />
            <div>
              <span className="block font-display text-xl font-bold text-white">
                {STORE.name}
              </span>
              <span className="text-xs text-[#C7B3A3]">
                Est. {STORE.estYear} • Portal Internal Pemilik
              </span>
            </div>
          </div>

          <h1 className="mt-8 text-3xl font-bold leading-tight text-white sm:text-4xl">
            Portal Pemilik &amp; Dashboard Analitik Penjualan
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#DBCCBF]">
            Halaman internal khusus pemilik UMKM Toko Roti DimoDali untuk
            mengakses Dasbor Analitik Penjualan interaktif berbasis Streamlit.
          </p>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-white/15 bg-black/20">
          <img
            src={STORE.locationPhotoUrl}
            alt="Toko Roti DimoDali"
            className="h-64 w-full object-cover object-[center_12%] sm:h-80"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[#E5D7CA]">
            <span>PORTAL INTERNAL OWNER</span>
            <span className="font-semibold text-[#FFE7D6]">
              /dashboardanalitik
            </span>
          </div>
        </div>
      </section>

      {/* Kolom Kanan: Form Login */}
      <section className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md rounded-3xl border border-border-warm bg-white p-6 shadow-sm sm:p-9">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE7D6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8A4B22]">
            <Lock className="h-3 w-3" />
            <span>AKSES KHUSUS PEMILIK</span>
          </span>

          <h2 className="mt-4 text-2xl font-bold text-[#2B2219]">
            Masuk ke Dashboard Analitik
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
            Masukkan kredensial pemilik Toko Roti DimoDali untuk membuka dasbor
            analitik penjualan.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-xs font-medium text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="owner-identifier"
                className="block text-xs font-semibold text-espresso"
              >
                Email / Username Pemilik
              </label>
              <input
                id="owner-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="owner@dimodalibakery.id"
                disabled={loading}
                required
                className="mt-1.5 w-full rounded-xl border border-border-warm bg-[#FFF8EE]/60 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted/60 focus:border-brown focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="owner-password"
                className="block text-xs font-semibold text-espresso"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="owner-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  disabled={loading}
                  required
                  className="w-full rounded-xl border border-border-warm bg-[#FFF8EE]/60 py-2.5 pl-3.5 pr-10 text-sm text-espresso placeholder:text-muted/60 focus:border-brown focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted hover:text-espresso"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-border-warm accent-[#5A3A25]"
                />
                <span>Ingat sesi saya</span>
              </label>
              <span className="text-[11px] text-muted">
                Khusus pengelola DimoDali
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[45px] w-full items-center justify-center gap-2 rounded-xl bg-[#5A3A25] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <span>Masuk ke Dashboard Analitik</span>
              )}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
