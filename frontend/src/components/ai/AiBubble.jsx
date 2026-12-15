import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import mascot from "../../assets/ai-mascot.png";

const HIDDEN_PREFIXES = ["/chat-ai", "/chat", "/dashboardanalitik"];

export default function AiBubble({ to = "/chat-ai", label = "Tanya AI" }) {
  const { pathname } = useLocation();

  const isHidden = HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isHidden) {
    return null;
  }

  const isSnackBoxPage =
    pathname === "/snack-box" || pathname.startsWith("/snack-box/");

  return (
    <div
      className={`fixed right-3 z-30 sm:right-6 ${
        isSnackBoxPage ? "bottom-24 lg:bottom-6" : "bottom-4 sm:bottom-6"
      }`}
    >
      <Link
        to={to}
        title={label}
        aria-label="Tanya DimoDali AI"
        className="group inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#5A3A25] text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-brown-dark sm:h-auto sm:w-auto sm:gap-2.5 sm:py-2 sm:pl-2.5 sm:pr-4"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#FFE7D6] p-0.5">
          <img
            src={mascot}
            alt=""
            className="h-7 w-7 rounded-full object-contain"
          />
          <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#C58B55] text-white">
            <Plus className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        </span>
        <span className="hidden text-xs font-semibold tracking-wide sm:inline sm:text-sm">
          {label}
        </span>
      </Link>
    </div>
  );
}
