"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Heart,
  Plus,
  Minus,
  ShoppingBag,
  Sparkles,
  Info,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { getDishMedia } from "@/data/dishMedia";
import { DishPhotoFrame } from "./DishPhotoFrame";

export function DishDetailModal() {
  const {
    lang,
    selectedDish,
    closeDishDetail,
    addItem,
    decrementItem,
    getQuantity,
    isFavourite,
    toggleFavourite,
    setIsCartOpen,
  } = useApp();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDishDetail();
    };
    if (selectedDish) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedDish, closeDishDetail]);

  if (!selectedDish) return null;

  const { item, category } = selectedDish;
  const media = getDishMedia(item, category);
  const qty = getQuantity(item.id);
  const fav = isFavourite(item.id);
  const isMrp = item.price === null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeDishDetail}
        className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/80 backdrop-blur-md p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={item.en}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl overflow-hidden rounded-[28px] border border-gold-500/40 bg-cream-50 dark:bg-charcoal-900 text-forest-900 dark:text-cream-100 shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
        >
          {/* Top Large Photograph */}
          <div className="relative w-full bg-forest-950">
            <DishPhotoFrame
              media={media}
              titleEn={item.en}
              titleMr={item.mr}
              lang={lang}
              showZoomHint={false}
            />

            {/* Top Controls */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-forest-950/75 px-3 py-1 text-[11px] font-semibold text-gold-300 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {lang === "en" ? "Pure Veg" : "शुद्ध शाकाहारी"}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavourite(item.id)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                    fav
                      ? "bg-rose-600 border-rose-400 text-white"
                      : "bg-forest-950/70 border-gold-500/35 text-cream-100 hover:bg-forest-900"
                  }`}
                  aria-label={fav ? "Remove from favourites" : "Add to favourites"}
                >
                  <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={closeDishDetail}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-950/70 border border-gold-500/35 text-cream-100 hover:bg-forest-900 backdrop-blur-md cursor-pointer"
                  aria-label="Close product detail"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Bottom Image Badges */}
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
              <span
                className={`rounded-full bg-forest-950/80 border border-gold-500/35 px-3 py-1 text-xs font-medium text-gold-300 backdrop-blur-md ${
                  lang === "mr" ? "font-marathi" : ""
                }`}
              >
                {lang === "en" ? category.en : category.mr}
              </span>
              {media.hasVerifiedImage && !media.isCustomUpload && (
                <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] text-cream-200/85 backdrop-blur-sm">
                  {media.productCode} •{" "}
                  {lang === "en" ? "Verified Match" : "अचूक फोटो"}
                </span>
              )}
            </div>
          </div>

          {/* Dish Content */}
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    className={`text-2xl sm:text-3xl font-bold text-forest-900 dark:text-cream-50 ${
                      lang === "mr" ? "font-marathi-display" : "font-serif"
                    }`}
                  >
                    {lang === "en" ? item.en : item.mr}
                  </h2>
                  {item.portion && (
                    <span className="rounded-full bg-gold-500/20 border border-gold-500/40 px-2.5 py-0.5 text-xs font-bold text-gold-600 dark:text-gold-300">
                      {item.portion}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1 text-sm sm:text-base text-gold-600 dark:text-gold-400 font-medium ${
                    lang === "en" ? "font-marathi" : "uppercase tracking-wider text-xs"
                  }`}
                >
                  {lang === "en" ? item.mr : item.en}
                </p>
              </div>

              <div className="shrink-0 text-right">
                {isMrp ? (
                  <span className="inline-block rounded-xl bg-gold-500/15 border border-gold-500/40 px-3.5 py-1.5 text-sm font-bold text-gold-600 dark:text-gold-300">
                    {item.priceDisplay}
                  </span>
                ) : (
                  <div className="text-3xl font-bold text-forest-900 dark:text-gold-300">
                    <span className="text-lg text-gold-600 mr-0.5">₹</span>
                    {item.priceDisplay}
                  </div>
                )}
              </div>
            </div>

            {/* Descriptive Culinary Note */}
            <div className="rounded-2xl border border-gold-500/20 bg-cream-100/80 dark:bg-charcoal-800/80 p-4 flex items-start gap-3">
              <Info className="h-4 w-4 text-gold-600 dark:text-gold-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-[#4a5b51] dark:text-cream-200/80 leading-relaxed">
                <span className="font-semibold text-forest-900 dark:text-gold-300 mr-1.5">
                  {lang === "en" ? "Culinary Note:" : "पदार्थाची माहिती:"}
                </span>
                <span className={lang === "mr" ? "font-marathi" : ""}>
                  {lang === "en" ? media.descriptionEn : media.descriptionMr}
                </span>
              </div>
            </div>

            {/* Ordering Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-cream-300 dark:border-gold-500/20">
              {qty === 0 ? (
                <button
                  type="button"
                  onClick={() => addItem(item, category.en, category.mr)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-forest-900 to-forest-800 dark:from-gold-500 dark:to-gold-400 px-6 py-3.5 text-sm font-bold text-gold-300 dark:text-forest-950 shadow-lg hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span className={lang === "mr" ? "font-marathi text-base" : ""}>
                    {lang === "en" ? "Add to Order Cart" : "ऑर्डर कार्टमध्ये जोडा"}
                  </span>
                </button>
              ) : (
                <div className="flex-1 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-forest-900 dark:bg-charcoal-800 p-1.5 border border-gold-500/35">
                    <button
                      type="button"
                      onClick={() => decrementItem(item.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-800 text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-colors cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold text-gold-300">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => addItem(item, category.en, category.mr)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-forest-950 hover:bg-gold-400 transition-colors cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      closeDishDetail();
                      setIsCartOpen(true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-5 py-3 text-sm font-bold text-forest-950 shadow-md hover:brightness-110 transition-all cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span className={lang === "mr" ? "font-marathi" : ""}>
                      {lang === "en" ? "Go to Cart" : "कार्ट पहा"}
                    </span>
                  </button>
                </div>
              )}

              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#66776d] dark:text-cream-200/60">
                <Sparkles className="h-3.5 w-3.5 text-gold-500" />
                <span>{lang === "en" ? "Original Menu Price" : "मूळ मेनू दर"}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
