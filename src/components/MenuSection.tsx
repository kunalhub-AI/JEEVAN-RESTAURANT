"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Plus,
  Minus,
  SlidersHorizontal,
  Sparkles,
  Check,
  Heart,
  Eye,
  ArrowUpDown,
  Clock,
  Leaf,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { getDishMedia } from "@/data/dishMedia";
import { DishPhotoFrame } from "./DishPhotoFrame";
import { withBasePath } from "@/lib/assetPath";
import type { MenuItem, MenuCategory } from "@/data/menuTypes";

interface MenuSectionProps {
  activeCategory: string;
  setActiveCategory: (categoryId: string) => void;
}

type SortMode = "default" | "price-asc" | "price-desc";
type DietFilter = "all" | "veg" | "non-veg";

function MenuDishCard({
  item,
  category,
}: {
  item: MenuItem;
  category: MenuCategory;
}) {
  const {
    lang,
    addItem,
    decrementItem,
    getQuantity,
    isFavourite,
    toggleFavourite,
    openDishDetail,
  } = useApp();
  const qty = getQuantity(item.id);
  const fav = isFavourite(item.id);
  const media = getDishMedia(item, category);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 5, ry: px * 5 });
  };

  const handleMouseLeave = () => setTilt({ rx: 0, ry: 0 });

  const isMrp = item.price === null;

  const isTilting = tilt.rx !== 0 || tilt.ry !== 0;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: isTilting
          ? `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
          : undefined,
        transition: "transform 180ms ease-out",
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white dark:bg-charcoal-900 shadow-[0_6px_24px_rgba(10,36,25,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:shadow-[0_18px_42px_rgba(10,36,25,0.14)] transition-shadow ${
        qty > 0
          ? "border-gold-500 ring-1 ring-gold-500/40"
          : "border-cream-300/90 dark:border-gold-500/20 hover:border-gold-500/60"
      }`}
    >
      {/* Food Photo Top */}
      <div
        onClick={() => openDishDetail(item, category)}
        className="relative w-full cursor-pointer"
      >
        <DishPhotoFrame
          media={media}
          titleEn={item.en}
          titleMr={item.mr}
          lang={lang}
        />

        {/* Veg Indicator + Portion + Heart */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded bg-white/95 border border-emerald-700 shadow-sm"
              title="Pure Veg"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
            </span>
            {item.portion && (
              <span className="rounded-full bg-forest-950/85 border border-gold-400/40 px-2 py-0.5 text-[10px] font-bold tracking-wider text-gold-300 backdrop-blur-sm">
                {item.portion}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavourite(item.id);
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md border transition-all cursor-pointer ${
              fav
                ? "bg-rose-600 border-rose-400 text-white"
                : "bg-forest-950/65 border-gold-400/35 text-cream-100 hover:bg-forest-900"
            }`}
            aria-label={fav ? "Remove from favourites" : "Save as favourite"}
          >
            <Heart className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Exact Original Price Badge */}
        <div className="absolute bottom-2.5 right-2.5 rounded-xl bg-forest-950/90 border border-gold-400/45 px-2.5 py-1 text-sm font-bold text-gold-300 backdrop-blur-md">
          {isMrp ? item.priceDisplay : `₹${item.priceDisplay}`}
        </div>
      </div>

      {/* Dish Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h4
            onClick={() => openDishDetail(item, category)}
            className={`text-base font-bold text-forest-900 dark:text-cream-50 hover:text-gold-600 dark:hover:text-gold-300 leading-snug break-words cursor-pointer transition-colors ${
              lang === "mr" ? "font-marathi text-[17px]" : "tracking-wide"
            }`}
          >
            {lang === "en" ? item.en : item.mr}
          </h4>

          <p
            className={`mt-0.5 text-xs text-[#5c6d63] dark:text-gold-300/80 break-words ${
              lang === "en"
                ? "font-marathi"
                : "tracking-wide uppercase text-[11px]"
            }`}
          >
            {lang === "en" ? item.mr : item.en}
          </p>

          <p
            className={`mt-2 text-[11px] text-[#66776d] dark:text-cream-200/65 line-clamp-2 ${
              lang === "mr" ? "font-marathi text-xs" : ""
            }`}
          >
            {lang === "en" ? media.descriptionEn : media.descriptionMr}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-cream-200 dark:border-gold-500/15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openDishDetail(item, category)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 dark:text-gold-300 hover:underline cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className={lang === "mr" ? "font-marathi" : ""}>
              {lang === "en" ? "View Details" : "माहिती पहा"}
            </span>
          </button>

          {qty === 0 ? (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => addItem(item, category.en, category.mr)}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest-900 dark:bg-gold-500 px-3.5 py-2 text-xs font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 transition-all cursor-pointer touch-manipulation"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className={lang === "mr" ? "font-marathi text-[13px]" : ""}>
                {lang === "en" ? "Add" : "जोडा"}
              </span>
            </motion.button>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full bg-forest-900 dark:bg-charcoal-800 p-1 border border-gold-500/35 text-cream-50 shadow-sm">
              <button
                type="button"
                onClick={() => decrementItem(item.id)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-800 text-gold-300 hover:bg-gold-500 hover:text-forest-950 active:scale-90 transition-all cursor-pointer touch-manipulation"
                aria-label={`Decrease quantity of ${item.en}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-6 text-center text-xs font-bold text-gold-300">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => addItem(item, category.en, category.mr)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-forest-950 hover:bg-gold-400 active:scale-90 transition-all cursor-pointer touch-manipulation"
                aria-label={`Increase quantity of ${item.en}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MenuSection({
  activeCategory,
  setActiveCategory,
}: MenuSectionProps) {
  const {
    lang,
    setLang,
    categories,
    favourites,
    recentlyViewed,
    openDishDetail,
  } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [dietFilter, setDietFilter] = useState<DietFilter>("all");
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Resolve recently viewed dishes
  const recentDishList = useMemo(() => {
    const out: Array<{ item: MenuItem; category: MenuCategory }> = [];
    for (const id of recentlyViewed) {
      for (const cat of categories) {
        const found = cat.items.find((i) => i.id === id && i.available !== false);
        if (found) {
          out.push({ item: found, category: cat });
          break;
        }
      }
    }
    return out;
  }, [recentlyViewed, categories]);

  const filteredCategories = useMemo(() => {
    if (dietFilter === "non-veg") return [];

    return categories
      .filter((cat) => activeCategory === "all" || cat.id === activeCategory)
      .map((cat) => {
        let items = cat.items.filter((item) => item.available !== false);

        if (onlyFavourites) {
          items = items.filter((item) => favourites.includes(item.id));
        }

        if (normalizedQuery) {
          const catMatch =
            cat.en.toLowerCase().includes(normalizedQuery) ||
            cat.mr.toLowerCase().includes(normalizedQuery);
          if (!catMatch) {
            items = items.filter(
              (item) =>
                item.en.toLowerCase().includes(normalizedQuery) ||
                item.mr.toLowerCase().includes(normalizedQuery) ||
                item.priceDisplay.toLowerCase().includes(normalizedQuery)
            );
          }
        }

        if (sortMode === "price-asc") {
          items = [...items].sort((a, b) => (a.price ?? 99999) - (b.price ?? 99999));
        } else if (sortMode === "price-desc") {
          items = [...items].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
        }

        return { ...cat, items };
      })
      .filter((cat) => cat.items.length > 0);
  }, [
    categories,
    activeCategory,
    normalizedQuery,
    sortMode,
    dietFilter,
    onlyFavourites,
    favourites,
  ]);

  const totalMatchingDishes = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [filteredCategories]
  );

  return (
    <section
      id="menu"
      className="relative py-16 sm:py-24 bg-gradient-to-b from-cream-100 via-cream-50 to-cream-200/70 dark:from-charcoal-950 dark:via-charcoal-900 dark:to-charcoal-950 transition-colors"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Menu Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-forest-900 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
            <Sparkles className="h-3.5 w-3.5 text-gold-400" />
            <span className={lang === "mr" ? "font-marathi tracking-normal text-sm" : ""}>
              {lang === "en" ? "Official Digital Menu" : "अधिकृत डिजिटल मेनू"}
            </span>
          </div>

          <h2
            className={`mt-4 text-3xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50 ${
              lang === "mr" ? "font-marathi-display" : "font-serif"
            }`}
          >
            {lang === "en" ? "Explore Our Complete Menu" : "आमचा संपूर्ण मेनू पहा"}
          </h2>

          <p
            className={`mt-2.5 text-xs sm:text-sm text-[#54645a] dark:text-cream-200/75 ${
              lang === "mr" ? "font-marathi text-sm" : ""
            }`}
          >
            {lang === "en"
              ? "Every dish name, Marathi translation, and price matches our original printed restaurant menu card."
              : "सर्व पदार्थांची नावे आणि दर आमच्या मूळ रेस्टॉरंट मेनू कार्डनुसार अचूक आहेत."}
          </p>
        </div>

        {/* Recently Viewed Dishes Strip */}
        {recentDishList.length > 0 && (
          <div className="mt-8 rounded-3xl border border-gold-500/25 bg-white/80 dark:bg-charcoal-900/80 p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-4 w-4 text-gold-600 dark:text-gold-400" />
              <h3
                className={`text-xs font-bold uppercase tracking-wider text-forest-900 dark:text-gold-300 ${
                  lang === "mr" ? "font-marathi tracking-normal text-sm" : ""
                }`}
              >
                {lang === "en" ? "Recently Viewed Dishes" : "नुकतेच पाहिलेले पदार्थ"}
              </h3>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {recentDishList.map(({ item, category }) => {
                const media = getDishMedia(item, category);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDishDetail(item, category)}
                    className="flex shrink-0 items-center gap-3 rounded-2xl border border-cream-300 dark:border-gold-500/20 bg-cream-50 dark:bg-charcoal-800 p-2 pr-4 hover:border-gold-500 transition-colors cursor-pointer text-left"
                  >
                    {media.image ? (
                      <img
                        src={withBasePath(media.image)}
                        alt={item.en}
                        className="h-11 w-14 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-14 items-center justify-center rounded-xl bg-forest-900 text-[10px] font-bold text-gold-300">
                        VEG
                      </div>
                    )}
                    <div>
                      <div
                        className={`text-xs font-bold text-forest-900 dark:text-cream-50 ${
                          lang === "mr" ? "font-marathi" : ""
                        }`}
                      >
                        {lang === "en" ? item.en : item.mr}
                      </div>
                      <div className="text-[11px] font-semibold text-gold-600 dark:text-gold-400">
                        {item.price !== null ? `₹${item.priceDisplay}` : item.priceDisplay}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sticky Search + Veg Filter + Price Sort + Category Bar */}
        <div className="sticky top-[62px] sm:top-[68px] z-30 mt-8 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-cream-100/95 dark:bg-charcoal-950/95 backdrop-blur-xl border-y sm:border border-gold-500/25 sm:rounded-3xl sm:p-4 shadow-[0_10px_30px_rgba(10,36,25,0.08)]">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            {/* Search Box */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-forest-700/70 dark:text-gold-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Search dishes in English or मराठी (e.g. Paneer, Thali, Misal, पनीर)..."
                    : "मराठी किंवा English मध्ये पदार्थ शोधा (उदा. पनीर, थाळी, मिसळ)..."
                }
                className={`w-full rounded-full border border-gold-500/35 bg-white dark:bg-charcoal-900 pl-11 pr-10 py-2.5 text-sm text-forest-900 dark:text-cream-100 placeholder:text-[#7c8c82] focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/25 ${
                  lang === "mr" ? "font-marathi" : ""
                }`}
                aria-label="Search menu dishes"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-forest-800/70 dark:text-cream-200 hover:bg-cream-200 dark:hover:bg-charcoal-800 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filters Row: Veg/Non-Veg + Sort + Favourites + Categories + Language */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Veg / Non-Veg Filter */}
              <div className="inline-flex items-center rounded-full border border-cream-300 dark:border-gold-500/30 bg-white dark:bg-charcoal-900 p-0.5 text-[11px] font-semibold">
                {(["all", "veg", "non-veg"] as DietFilter[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDietFilter(mode)}
                    className={`rounded-full px-2.5 py-1.5 transition-colors cursor-pointer ${
                      dietFilter === mode
                        ? "bg-forest-900 dark:bg-gold-500 text-gold-300 dark:text-forest-950"
                        : "text-forest-900 dark:text-cream-200 hover:text-gold-600"
                    }`}
                  >
                    {mode === "all"
                      ? lang === "en"
                        ? "All"
                        : "सर्व"
                      : mode === "veg"
                      ? lang === "en"
                        ? "Pure Veg"
                        : "शाकाहारी"
                      : lang === "en"
                      ? "Non-Veg"
                      : "मांसाहारी"}
                  </button>
                ))}
              </div>

              {/* Sort by Price */}
              <div className="relative inline-flex items-center">
                <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-gold-600 dark:text-gold-400" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Sort dishes by price"
                  className="appearance-none rounded-full border border-cream-300 dark:border-gold-500/30 bg-white dark:bg-charcoal-900 pl-8 pr-7 py-2 text-xs font-semibold text-forest-900 dark:text-cream-100 focus:border-gold-500 focus:outline-none cursor-pointer"
                >
                  <option value="default">
                    {lang === "en" ? "Sort: Menu Order" : "क्रम: मूळ मेनू"}
                  </option>
                  <option value="price-asc">
                    {lang === "en" ? "Price: Low to High" : "दर: कमी ते जास्त"}
                  </option>
                  <option value="price-desc">
                    {lang === "en" ? "Price: High to Low" : "दर: जास्त ते कमी"}
                  </option>
                </select>
              </div>

              {/* Favourites Toggle */}
              <button
                type="button"
                onClick={() => setOnlyFavourites((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  onlyFavourites
                    ? "bg-rose-600 border-rose-500 text-white"
                    : "bg-white dark:bg-charcoal-900 border-cream-300 dark:border-gold-500/30 text-forest-900 dark:text-cream-100 hover:border-rose-400"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${onlyFavourites ? "fill-current" : ""}`}
                />
                <span>{favourites.length}</span>
              </button>

              {/* Categories Modal Trigger */}
              <button
                type="button"
                onClick={() => setCatDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/20 dark:border-gold-500/30 bg-white dark:bg-charcoal-900 px-3.5 py-2 text-xs font-semibold text-forest-900 dark:text-cream-100 hover:border-gold-500 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-gold-600 dark:text-gold-400" />
                <span className={lang === "mr" ? "font-marathi" : ""}>
                  {categories.length}
                </span>
              </button>

              {/* Language Pill */}
              <div className="hidden sm:flex items-center rounded-full border border-gold-500/40 bg-forest-900 p-0.5">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`rounded-full px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    lang === "en"
                      ? "bg-gold-500 text-forest-950"
                      : "text-cream-100/80 hover:text-gold-300"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("mr")}
                  className={`rounded-full px-2.5 py-1.5 text-[11px] font-bold font-marathi transition-colors cursor-pointer ${
                    lang === "mr"
                      ? "bg-gold-500 text-forest-950"
                      : "text-cream-100/80 hover:text-gold-300"
                  }`}
                >
                  मराठी
                </button>
              </div>
            </div>
          </div>

          {/* Animated Horizontal Category Pills */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer touch-manipulation ${
                activeCategory === "all"
                  ? "text-forest-950"
                  : "text-forest-900 dark:text-cream-100 bg-white dark:bg-charcoal-900 border border-cream-300 dark:border-gold-500/20 hover:border-gold-500/60"
              }`}
            >
              {activeCategory === "all" && (
                <motion.span
                  layoutId="active-cat-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 shadow-sm"
                />
              )}
              <span className={`relative z-10 ${lang === "mr" ? "font-marathi" : ""}`}>
                {lang === "en" ? "All Menu" : "संपूर्ण मेनू"}
              </span>
            </button>

            {categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer touch-manipulation ${
                    isActive
                      ? "text-forest-950"
                      : "text-forest-900 dark:text-cream-100 bg-white dark:bg-charcoal-900 border border-cream-300 dark:border-gold-500/20 hover:border-gold-500/60"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-cat-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 shadow-sm"
                    />
                  )}
                  <span className={`relative z-10 ${lang === "mr" ? "font-marathi" : ""}`}>
                    {lang === "en" ? cat.en : cat.mr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-6 flex items-center justify-between text-xs text-[#54645a] dark:text-cream-200/70">
          <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
            {lang === "en"
              ? `Showing ${totalMatchingDishes} dishes across ${filteredCategories.length} categories`
              : `${filteredCategories.length} विभागांमधील ${totalMatchingDishes} पदार्थ`}
          </span>
          {(activeCategory !== "all" ||
            searchQuery ||
            onlyFavourites ||
            dietFilter !== "all" ||
            sortMode !== "default") && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setSearchQuery("");
                setOnlyFavourites(false);
                setDietFilter("all");
                setSortMode("default");
              }}
              className="font-semibold text-forest-800 dark:text-gold-300 underline underline-offset-4 hover:text-gold-600 cursor-pointer"
            >
              {lang === "en" ? "Reset all filters" : "सर्व फिल्टर काढा"}
            </button>
          )}
        </div>

        {/* Empty / Pure Veg Notice / Dish Grid */}
        {dietFilter === "non-veg" ? (
          <div className="mt-12 rounded-3xl border border-emerald-500/30 bg-white dark:bg-charcoal-900 p-10 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
              <Leaf className="h-7 w-7" />
            </div>
            <h3
              className={`text-xl font-bold text-forest-900 dark:text-cream-50 ${
                lang === "mr" ? "font-marathi" : "font-serif"
              }`}
            >
              {lang === "en"
                ? "Jeevan Restaurant is 100% Pure Vegetarian"
                : "जीवन रेस्टॉरंट १००% शुद्ध शाकाहारी आहे"}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-[#54645a] dark:text-cream-200/75 max-w-md mx-auto">
              {lang === "en"
                ? "No non-vegetarian items are served on the original Jeevan Restaurant menu. Switch back to Pure Veg to explore all 197 vegetarian dishes."
                : "आमच्या मूळ मेनूवर सर्व पदार्थ शुद्ध शाकाहारी आहेत."}
            </p>
            <button
              type="button"
              onClick={() => setDietFilter("veg")}
              className="mt-5 rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-2.5 text-xs font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
            >
              {lang === "en" ? "Show Pure Veg Menu" : "शुद्ध शाकाहारी मेनू पहा"}
            </button>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-gold-500/25 bg-white dark:bg-charcoal-900 p-12 text-center shadow-sm">
            <p
              className={`text-lg font-semibold text-forest-900 dark:text-cream-50 ${
                lang === "mr" ? "font-marathi" : "font-serif"
              }`}
            >
              {onlyFavourites
                ? lang === "en"
                  ? "No favourite dishes saved yet"
                  : "अद्याप कोणतेही आवडते पदार्थ जतन केलेले नाहीत"
                : lang === "en"
                ? `No dishes found for "${searchQuery}"`
                : `"${searchQuery}" साठी कोणतेही पदार्थ सापडले नाहीत`}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
                setOnlyFavourites(false);
              }}
              className="mt-4 rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-2.5 text-xs font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 cursor-pointer"
            >
              {lang === "en" ? "Show All Dishes" : "सर्व पदार्थ दाखवा"}
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {filteredCategories.map((category) => (
              <div
                key={category.id}
                id={`cat-${category.id}`}
                className="scroll-mt-44"
              >
                {/* Category Banner */}
                <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-gold-500/30 pb-3 mb-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-gold-400 to-gold-600" />
                      <h3
                        className={`text-2xl sm:text-3xl font-bold text-forest-900 dark:text-cream-50 ${
                          lang === "mr"
                            ? "font-marathi-display"
                            : "font-serif tracking-wide"
                        }`}
                      >
                        {lang === "en" ? category.en : category.mr}
                      </h3>
                    </div>
                    <p
                      className={`mt-1 ml-4 text-xs sm:text-sm text-gold-600 dark:text-gold-400 font-medium ${
                        lang === "en"
                          ? "font-marathi"
                          : "uppercase tracking-wider text-xs"
                      }`}
                    >
                      {lang === "en" ? category.mr : category.en}
                    </p>
                  </div>
                  <span className="rounded-full bg-forest-900/10 dark:bg-gold-500/15 px-3 py-1 text-xs font-semibold text-forest-800 dark:text-gold-300">
                    {category.items.length} {lang === "en" ? "items" : "पदार्थ"}
                  </span>
                </div>

                {/* Dish Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {category.items.map((item) => (
                    <MenuDishCard key={item.id} item={item} category={category} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Category Jump Modal */}
      <AnimatePresence>
        {catDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCatDrawerOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-forest-950/75 backdrop-blur-sm p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-cream-50 dark:bg-charcoal-900 border border-gold-500/35 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 bg-forest-900 text-cream-50">
                <div>
                  <h3
                    className={`text-lg font-bold text-gold-300 ${
                      lang === "mr" ? "font-marathi" : "font-serif"
                    }`}
                  >
                    {lang === "en" ? "Jump to Category" : "विभाग निवडा"}
                  </h3>
                  <p className="text-[11px] text-cream-200/75">
                    {categories.length}{" "}
                    {lang === "en" ? "Menu Categories" : "मेनू विभाग"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCatDrawerOpen(false)}
                  className="rounded-full p-2 text-cream-100 hover:bg-forest-800 cursor-pointer"
                  aria-label="Close categories"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="overflow-y-auto p-4 divide-y divide-cream-200 dark:divide-gold-500/15">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    setCatDrawerOpen(false);
                  }}
                  className="w-full flex items-center justify-between py-3 px-3 rounded-xl hover:bg-cream-200/70 dark:hover:bg-charcoal-800 transition-colors cursor-pointer"
                >
                  <span
                    className={`font-semibold text-forest-900 dark:text-cream-50 ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en" ? "All Categories" : "सर्व विभाग"}
                  </span>
                  {activeCategory === "all" && (
                    <Check className="h-4 w-4 text-gold-600 dark:text-gold-400" />
                  )}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setCatDrawerOpen(false);
                    }}
                    className="w-full flex items-center justify-between py-3 px-3 rounded-xl hover:bg-cream-200/70 dark:hover:bg-charcoal-800 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div
                        className={`text-sm font-semibold text-forest-900 dark:text-cream-50 ${
                          lang === "mr" ? "font-marathi" : ""
                        }`}
                      >
                        {lang === "en" ? cat.en : cat.mr}
                      </div>
                      <div
                        className={`text-xs text-[#64756b] dark:text-cream-200/65 ${
                          lang === "en" ? "font-marathi" : ""
                        }`}
                      >
                        {lang === "en" ? cat.mr : cat.en}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-forest-900/10 dark:bg-gold-500/15 px-2.5 py-0.5 text-xs font-semibold text-forest-800 dark:text-gold-300">
                        {cat.items.length}
                      </span>
                      {activeCategory === cat.id && (
                        <Check className="h-4 w-4 text-gold-600 dark:text-gold-400" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
