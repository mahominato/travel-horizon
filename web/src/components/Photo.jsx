import { useState } from "react";
import { Mountain } from "lucide-react";

const WIDTHS = [640, 1280, 1920];

/**
 * Responsive photo. Library photos ("photo:<id>") come in three WebP widths with a JPEG fallback;
 * uploaded photos ("/uploads/...") are served as uploaded.
 */
export default function Photo({ src, alt, sizes = "100vw", className = "", imgClassName = "", priority = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-mountain-100 text-mountain-300 ${className}`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
        <Mountain size={40} aria-hidden="true" />
      </div>
    );
  }
  const common = {
    alt: alt || "",
    loading: priority ? "eager" : "lazy",
    decoding: priority ? "sync" : "async",
    fetchpriority: priority ? "high" : undefined,
    onError: () => setFailed(true),
    className: `h-full w-full object-cover ${imgClassName}`,
  };
  if (src.startsWith("photo:")) {
    const id = src.slice(6);
    return (
      <picture className={`block overflow-hidden ${className}`}>
        <source type="image/webp" sizes={sizes} srcSet={WIDTHS.map((w) => `/photos/${id}-${w}.webp ${w}w`).join(", ")} />
        <img src={`/photos/${id}-1280.jpg`} {...common} />
      </picture>
    );
  }
  return (
    <div className={`overflow-hidden ${className}`}>
      <img src={src} {...common} />
    </div>
  );
}

export function photoCredit(credits, src) {
  if (!src?.startsWith("photo:")) return null;
  return credits?.[src.slice(6)] || null;
}
