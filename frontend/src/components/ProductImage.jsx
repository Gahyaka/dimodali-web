import { useState } from "react";
import { Croissant } from "lucide-react";

export default function ProductImage({
  src,
  fallbackSrc = "",
  alt,
  label = "DimoDali",
  className = "h-44 w-full",
  compact = false,
}) {
  const candidates = [src, fallbackSrc].filter(
    (val, idx, arr) => Boolean(val) && arr.indexOf(val) === idx,
  );
  const candidatesKey = candidates.join("|");
  const [failedState, setFailedState] = useState({ key: "", index: -1 });

  const failedIndex =
    failedState.key === candidatesKey ? failedState.index : -1;
  const activeSrc = candidates[failedIndex + 1] || "";

  if (!activeSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-border-warm/70 bg-[radial-gradient(circle_at_top,_var(--color-cream-soft)_0%,_var(--color-cream-muted)_100%)] text-brown select-none ${className}`}
      >
        <Croissant
          strokeWidth={1.5}
          className={
            compact
              ? "h-5 w-5 text-caramel-deep/75"
              : "mb-1.5 h-7 w-7 text-caramel-deep/75"
          }
        />
        {!compact && (
          <span className="max-w-[90%] truncate px-2 text-center font-display text-xs font-semibold text-brown/80">
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() =>
        setFailedState({ key: candidatesKey, index: failedIndex + 1 })
      }
      className={`rounded-xl border border-border-warm/60 bg-cream-muted object-cover ${className}`}
    />
  );
}
