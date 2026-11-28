import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ShoppingBag, X } from "lucide-react";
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

  return (
    <header className="sticky top-0 z-40 border-b border-border-warm bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1288px] items-center justify-between px-4 sm:h-[78px] sm:px-6 lg:px-8">
        <Link
          to="/menu"
          className="font-display text-2xl font-bold tracking-tight text-brown sm:text-[26px]"
        >
          DimoDali
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `border-b-2 py-1 text-sm transition-colors ${
                  isActive
                    ? "border-caramel-deep font-semibold text-espresso"
                    : "border-transparent font-medium text-muted hover:text-espresso"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Cart CTA */}
        <div className="hidden md:flex">
          <NavLink
            to="/rincian-pesanan"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? "border-brown bg-brown text-white"
                  : "border-border-warm bg-white text-brown hover:border-brown hover:bg-cream-soft"
              }`
            }
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Rincian Pesanan ({cartCount})</span>
          </NavLink>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <NavLink
            to="/rincian-pesanan"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border px-3 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-brown bg-brown text-white"
                  : "border-brown bg-cream-soft text-brown"
              }`
            }
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Pesanan ({cartCount})</span>
          </NavLink>

          <button
            type="button"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[9px] border border-border-warm bg-cream-soft text-brown"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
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
                  `rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-cream-soft font-semibold text-caramel-deep"
                      : "font-medium text-brown hover:bg-cream"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
