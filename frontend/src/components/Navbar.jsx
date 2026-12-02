import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, ShoppingBag, X } from "lucide-react";
import { STORE } from "../config/store";
import { useCart } from "../context/useCart";

const navItems = [
  { to: "/", label: "Beranda" },
  { to: "/menu", label: "Menu" },
  { to: "/snack-box", label: "Snack Box" },
  { to: "/chat-ai", label: "Chat AI" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { cartCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLokasiClick = (event) => {
    event.preventDefault();
    setMobileOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById("lokasi");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    navigate("/#lokasi");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border-warm/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[66px] max-w-[1312px] items-center justify-between px-4 sm:h-[76px] sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 group"
        >
          <img
            src={STORE.logoUrl}
            alt="Logo Toko Roti DimoDali"
            className="h-9 w-9 shrink-0 rounded-full border border-border-warm object-cover sm:h-10 sm:w-10"
          />
          <div className="leading-tight">
            <span className="block font-display text-lg font-bold tracking-tight text-espresso transition-colors group-hover:text-brown sm:text-xl">
              {STORE.shortName}
            </span>
            <span className="hidden text-[11px] font-medium text-muted sm:block">
              {STORE.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `border-b-2 py-1 text-sm transition-colors ${
                  isActive
                    ? "border-brown font-semibold text-espresso"
                    : "border-transparent font-medium text-muted hover:text-espresso"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <a
            href="/#lokasi"
            onClick={handleLokasiClick}
            className="border-b-2 border-transparent py-1 text-sm font-medium text-muted transition-colors hover:text-espresso"
          >
            Lokasi
          </a>
        </nav>

        {/* Desktop Cart CTA */}
        <div className="hidden md:flex">
          <NavLink
            to="/rincian-pesanan"
            className={({ isActive }) =>
              `inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? "border-brown bg-brown text-white"
                  : "border-[#E6D7C5] bg-[#F7EBDB] text-espresso hover:border-brown/60 hover:bg-[#EFE0CB]"
              }`
            }
          >
            <ShoppingBag className="h-3.5 w-3.5 text-brown" />
            <span>Keranjang ({cartCount})</span>
          </NavLink>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <NavLink
            to="/rincian-pesanan"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? "border-brown bg-brown text-white"
                  : "border-[#E6D7C5] bg-[#F7EBDB] text-espresso"
              }`
            }
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{cartCount}</span>
          </NavLink>

          <button
            type="button"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-warm bg-cream-soft text-brown"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-border-warm bg-white px-4 py-3 md:hidden"
        >
          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? "bg-[#F7EBDB] font-semibold text-espresso"
                      : "font-medium text-brown hover:bg-cream"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href="/#lokasi"
              onClick={handleLokasiClick}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-brown transition-colors hover:bg-cream"
            >
              Lokasi Toko
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
