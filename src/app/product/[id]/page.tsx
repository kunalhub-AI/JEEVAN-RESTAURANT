"use client";

import React, { use } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Minus, Heart, ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { CartDrawer } from "@/components/CartDrawer";
import { useApp } from "@/context/AppContext";
import { getDishMedia } from "@/data/dishMedia";
import { DishPhotoFrame } from "@/components/DishPhotoFrame";

export default function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    lang,
    categories,
    addItem,
    decrementItem,
    getQuantity,
    isFavourite,
    toggleFavourite,
  } = useApp();

  let foundItem = null;
  let foundCat = null;
  for (const cat of categories) {
    const it = cat.items.find((x) => x.id === id);
    if (it) {
      foundItem = it;
      foundCat = cat;
      break;
    }
  }

  if (!foundItem || !foundCat) {
    return (
      <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
        <Navbar />
        <main className="pt-32 pb-24 px-4 text-center">
          <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-50">
            Dish Not Found
          </h1>
          <Link
            href="/menu"
            className="mt-5 inline-block rounded-full bg-forest-900 px-6 py-3 text-xs font-bold text-gold-300"
          >
            Return to Complete Menu
          </Link>
        </main>
        <ContactSection />
      </div>
    );
  }

  const media = getDishMedia(foundItem, foundCat);
  const qty = getQuantity(foundItem.id);
  const fav = isFavourite(foundItem.id);
  const related = foundCat.items
    .filter((x) => x.id !== foundItem.id && x.available !== false)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-6xl pt-28 pb-20 px-4 sm:px-6">
        <Link
          href={`/menu?category=${encodeURIComponent(foundCat.id)}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-forest-900 dark:text-gold-300 hover:underline mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {foundCat.en}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-6 sm:p-8 shadow-xl">
          <div className="lg:col-span-6 overflow-hidden rounded-2xl">
            <DishPhotoFrame
              media={media}
              titleEn={foundItem.en}
              titleMr={foundItem.mr}
              lang={lang}
              showZoomHint={false}
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  100% Pure Veg • {media.productCode}
                </span>
                <button
                  type="button"
                  onClick={() => toggleFavourite(foundItem.id)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border cursor-pointer ${
                    fav
                      ? "bg-rose-600 border-rose-500 text-white"
                      : "border-cream-300 dark:border-gold-500/30 text-forest-900 dark:text-cream-100"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
                </button>
              </div>

              <h1 className="mt-4 font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
                {foundItem.en}
              </h1>
              <p className="mt-1 text-lg font-marathi font-semibold text-gold-600 dark:text-gold-400">
                {foundItem.mr}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <div className="text-3xl font-bold text-forest-900 dark:text-gold-300">
                  {foundItem.price !== null
                    ? `₹${foundItem.priceDisplay}`
                    : foundItem.priceDisplay}
                </div>
                {foundItem.portion && (
                  <span className="rounded-full bg-gold-500/20 px-3 py-1 text-xs font-bold text-gold-700 dark:text-gold-300">
                    {foundItem.portion} PORTION
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    foundItem.available !== false
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-red-500/15 text-red-700"
                  }`}
                >
                  {foundItem.available !== false ? "Available" : "Sold Out"}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#526359] dark:text-cream-200/80">
                {lang === "en" ? media.descriptionEn : media.descriptionMr}
              </p>
            </div>

            <div className="pt-4 border-t border-cream-200 dark:border-gold-500/20 flex flex-wrap items-center gap-3">
              {foundItem.available === false ? (
                <span className="text-sm font-bold text-red-600">
                  Currently unavailable for ordering
                </span>
              ) : qty === 0 ? (
                <button
                  type="button"
                  onClick={() => addItem(foundItem, foundCat.en, foundCat.mr)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-forest-900 to-forest-800 dark:from-gold-500 dark:to-gold-400 px-6 py-3.5 text-sm font-bold text-gold-300 dark:text-forest-950 shadow-lg cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add to Cart
                </button>
              ) : (
                <>
                  <div className="inline-flex items-center gap-2 rounded-full bg-forest-900 p-1.5">
                    <button
                      type="button"
                      onClick={() => decrementItem(foundItem.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-800 text-gold-300 cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold text-gold-300">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addItem(foundItem, foundCat.en, foundCat.mr)
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-forest-950 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <Link
                    href="/checkout"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gold-500 px-6 py-3.5 text-sm font-bold text-forest-950"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Checkout Now
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50 mb-5">
              More in {foundCat.en}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map((rel) => {
                const rm = getDishMedia(rel, foundCat);
                return (
                  <Link
                    key={rel.id}
                    href={`/product/${rel.id}`}
                    className="group overflow-hidden rounded-2xl border border-gold-500/25 bg-white dark:bg-charcoal-900 shadow-sm hover:shadow-lg transition-all"
                  >
                    <DishPhotoFrame
                      media={rm}
                      titleEn={rel.en}
                      titleMr={rel.mr}
                      lang={lang}
                      showZoomHint={false}
                    />
                    <div className="p-4">
                      <div className="font-bold text-sm text-forest-900 dark:text-cream-50">
                        {rel.en}
                      </div>
                      <div className="text-xs font-marathi text-gold-600">
                        {rel.mr}
                      </div>
                      <div className="mt-1 text-sm font-bold text-forest-900 dark:text-gold-300">
                        {rel.price !== null ? `₹${rel.priceDisplay}` : rel.priceDisplay}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </main>
      <ContactSection />
      <CartDrawer />
    </div>
  );
}
