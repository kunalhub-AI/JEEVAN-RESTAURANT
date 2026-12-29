"use client";

import React, { useEffect, useState } from "react";
import { UtensilsCrossed, Maximize2, Coffee } from "lucide-react";
import type { DishMediaInfo } from "@/data/dishMedia";
import type { Language } from "@/data/menuTypes";
import { withBasePath } from "@/lib/assetPath";

interface DishPhotoFrameProps {
  media: DishMediaInfo;
  titleEn: string;
  titleMr: string;
  lang: Language;
  aspectClass?: string;
  showZoomHint?: boolean;
}

export function DishPhotoFrame({
  media,
  titleEn,
  titleMr,
  lang,
  aspectClass = "aspect-[16/10] min-h-[190px]",
  showZoomHint = true,
}: DishPhotoFrameProps) {
  const [imgError, setImgError] = useState(false);

  // Always reset error state whenever the image source changes
  useEffect(() => {
    setImgError(false);
  }, [media.image]);

  const hasValidImage = Boolean(media.image) && !imgError;

  if (hasValidImage && media.image) {
    return (
      <div
        className={`relative ${aspectClass} w-full overflow-hidden bg-forest-950`}
      >
        <img
          src={withBasePath(media.image)}
          alt={media.alt}
          decoding="async"
          onError={() => setImgError(true)}
          className="absolute inset-0 block h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-950/75 via-transparent to-transparent" />
        {showZoomHint && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-full bg-forest-950/75 border border-gold-400/35 px-2 py-0.5 text-[10px] font-medium text-gold-300 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
            <Maximize2 className="h-2.5 w-2.5" />
            <span>{lang === "en" ? "Preview" : "पहा"}</span>
          </div>
        )}
      </div>
    );
  }

  // Clean Beverage / Sweet Emblem Card (never displays an unrelated savoury dish)
  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-gradient-to-br from-forest-950 via-forest-900 to-[#0e2d1f] flex flex-col items-center justify-center p-4 text-center`}
    >
      <div
        className="pointer-events-none absolute inset-2 rounded-xl border border-gold-500/25"
        aria-hidden="true"
      />
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-500/45 bg-forest-950/75 text-gold-300 shadow-inner mb-2">
        {media.isBeverageOrSweet ? (
          <Coffee className="h-5 w-5" />
        ) : (
          <UtensilsCrossed className="h-5 w-5" />
        )}
      </div>
      <p
        className={`text-sm font-bold text-cream-50 line-clamp-1 max-w-[88%] ${
          lang === "mr" ? "font-marathi" : "font-serif tracking-wide"
        }`}
      >
        {lang === "en" ? titleEn : titleMr}
      </p>
      <span className="mt-1 text-[11px] font-marathi text-gold-300/85">
        {lang === "en" ? titleMr : titleEn}
      </span>
    </div>
  );
}
