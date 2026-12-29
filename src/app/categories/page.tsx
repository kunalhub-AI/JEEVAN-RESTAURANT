"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { CartDrawer } from "@/components/CartDrawer";
import { FloatingUtilities } from "@/components/FloatingUtilities";
import { useApp } from "@/context/AppContext";
import { getDishMedia } from "@/data/dishMedia";
import { DishPhotoFrame } from "@/components/DishPhotoFrame";

export default function FoodCategoriesPage() {
  const { lang, categories } = useApp();

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-7xl pt-28 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
            {categories.length} Culinary Sections
          </span>
          <h1 className="mt-1 font-serif text-3xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50">
            {lang === "en" ? "Food Categories" : "सर्व खाद्य विभाग"}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => {
            const firstDish = cat.items[0];
            const media = firstDish
              ? getDishMedia(firstDish, cat)
              : {
                  productCode: cat.id,
                  image: "/images/paneer-butter-masala.webp",
                  alt: cat.en,
                  hasVerifiedImage: true,
                  isCategoryPreview: true,
                  isCustomUpload: false,
                  isBeverageOrSweet: false,
                  descriptionEn: cat.descriptionEn,
                  descriptionMr: cat.descriptionMr,
                };
            return (
              <Link
                key={cat.id}
                href={`/menu?category=${encodeURIComponent(cat.id)}`}
                className="group overflow-hidden rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 shadow-md hover:shadow-xl transition-all"
              >
                <DishPhotoFrame
                  media={media}
                  titleEn={cat.en}
                  titleMr={cat.mr}
                  lang={lang}
                  showZoomHint={false}
                />
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-cream-50 group-hover:text-gold-600">
                      {lang === "en" ? cat.en : cat.mr}
                    </h2>
                    <span className="rounded-full bg-forest-900/10 dark:bg-gold-500/20 px-3 py-0.5 text-xs font-bold text-forest-900 dark:text-gold-300">
                      {cat.items.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-marathi text-gold-600 dark:text-gold-400">
                    {lang === "en" ? cat.mr : cat.en}
                  </p>
                  <p className="mt-2 text-xs text-[#5a6b60] dark:text-cream-200/75 line-clamp-2">
                    {lang === "en" ? cat.descriptionEn : cat.descriptionMr}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-forest-900 dark:text-gold-300">
                    <span>{lang === "en" ? "Explore Category" : "विभाग पहा"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <ContactSection />
      <CartDrawer />
      <FloatingUtilities />
    </div>
  );
}
