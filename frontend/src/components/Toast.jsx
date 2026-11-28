import { CheckCircle2, Info, X } from "lucide-react";
import { useCart } from "../context/useCart";

export default function Toast() {
  const { toast, dismissToast } = useCart();
  if (!toast) return null;

  const isSuccess = toast.type === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-4 right-4 z-50 animate-fade-in sm:left-auto sm:right-6 sm:w-full sm:max-w-sm"
    >
      <div
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
          isSuccess
            ? "border-success-border bg-success-bg text-success-text"
            : "border-border-warm bg-white text-espresso"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-wa" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-caramel-deep" />
        )}
        <p className="text-xs font-medium leading-relaxed">{toast.message}</p>
        <button
          type="button"
          onClick={dismissToast}
          className="-my-2 -mr-2 ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg opacity-75 transition-opacity hover:opacity-100"
          aria-label="Tutup notifikasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
