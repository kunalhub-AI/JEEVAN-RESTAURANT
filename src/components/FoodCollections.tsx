"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  Plus,
  Minus,
  Heart,
  Sparkles,
  Camera,
  ShieldCheck,
  QrCode,
  MessageCircle,
  Leaf,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { getDishMedia } from "@/data/dishMedia";
import { DishPhotoFrame } from "./DishPhotoFrame";
import { withBasePath } from "@/lib/assetPath";
import type { MenuCategory, MenuItem } from "@/data/menuTypes";

interface FoodCollectionsProps {
  onSelectCategory: (categoryId: string) => void;
}

function ShowcaseDishCard({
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
  const media = getDishMedia(item, category);
  const qty = getQuantity(item.id);
  const fav = isFavourite(item.id);

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25 }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-gold-500/25 bg-white dark:bg-charcoal-900 shadow-[0_10px_34px_rgba(10,36,25,0.08)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
    >
      {/* Image Container */}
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

        {/* Veg Badge & Heart */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-forest-950/75 border border-gold-400/40 px-2.5 py-0.5 text-[10px] font-semibold text-gold-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            VEG
          </span>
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
            aria-label="Toggle favourite"
          >
            <Heart className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Price Pill */}
        <div className="absolute bottom-3 right-3 rounded-xl bg-forest-950/85 border border-gold-400/45 px-3 py-1 text-sm font-bold text-gold-300 backdrop-blur-md">
          {item.price !== null ? `₹${item.priceDisplay}` : item.priceDisplay}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <h4
            onClick={() => openDishDetail(item, category)}
            className={`text-base sm:text-lg font-bold text-forest-900 dark:text-cream-50 hover:text-gold-600 dark:hover:text-gold-300 transition-colors cursor-pointer ${
              lang === "mr" ? "font-marathi" : ""
            }`}
          >
            {lang === "en" ? item.en : item.mr}
          </h4>
          <p
            className={`mt-0.5 text-xs text-gold-600 dark:text-gold-400 ${
              lang === "en" ? "font-marathi" : "uppercase tracking-wide text-[11px]"
            }`}
          >
            {lang === "en" ? item.mr : item.en}
          </p>
          <p
            className={`mt-2 text-xs text-[#55665c] dark:text-cream-200/70 line-clamp-2 ${
              lang === "mr" ? "font-marathi" : ""
            }`}
          >
            {lang === "en" ? media.descriptionEn : media.descriptionMr}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-cream-200 dark:border-gold-500/15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openDishDetail(item, category)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 dark:text-gold-300 hover:underline cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className={lang === "mr" ? "font-marathi" : ""}>
              {lang === "en" ? "View Details" : "माहिती पहा"}
            </span>
          </button>

          {qty === 0 ? (
            <button
              type="button"
              onClick={() => addItem(item, category.en, category.mr)}
              className="inline-flex items-center gap-1 rounded-full bg-forest-900 dark:bg-gold-500 px-3.5 py-1.5 text-xs font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className={lang === "mr" ? "font-marathi" : ""}>
                {lang === "en" ? "Add" : "जोडा"}
              </span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full bg-forest-900 dark:bg-charcoal-800 p-0.5 border border-gold-500/35">
              <button
                type="button"
                onClick={() => decrementItem(item.id)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-800 text-gold-300 cursor-pointer"
                aria-label="Decrease"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-5 text-center text-xs font-bold text-gold-300">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => addItem(item, category.en, category.mr)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-500 text-forest-950 cursor-pointer"
                aria-label="Increase"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function FoodCollections({ onSelectCategory }: FoodCollectionsProps) {
  const { lang, categories, openDishDetail, addItem } = useApp();

  const findCategory = (id: string) => categories.find((c) => c.id === id);

  const pickDishes = (pairs: Array<{ catId: string; dishId: string }>) => {
    const out: Array<{ item: MenuItem; category: MenuCategory }> = [];
    for (const { catId, dishId } of pairs) {
      const cat = findCategory(catId);
      const item = cat?.items.find((i) => i.id === dishId && i.available !== false);
      if (cat && item) out.push({ item, category: cat });
    }
    return out;
  };

  // Curated Signature Selections — strictly 100% verified exact-match dishes
  const signatureDishes = pickDishes([
    { catId: "spl-punjabi-dishes", dishId: "spl-punjabi-16" }, // PANEER BUTTER MASALA
    { catId: "spl-punjabi-dishes", dishId: "spl-punjabi-17" }, // PANEER TIKKA MASALA
    { catId: "thali", dishId: "thali-1" }, // MAHARASHTRIAN THALI
    { catId: "snacks", dishId: "snacks-7" }, // PAV BHAJI
    { catId: "rice", dishId: "rice-9" }, // VEG BRYANI
    { catId: "chinese-starter", dishId: "chinese-1" }, // PANEER CHILLI
  ]);

  const punjabiCollection = pickDishes([
    { catId: "spl-punjabi-dishes", dishId: "spl-punjabi-2" }, // PANEER KADHAI
    { catId: "spl-punjabi-dishes", dishId: "spl-punjabi-16" }, // PANEER BUTTER MASALA
    { catId: "spl-punjabi-dishes", dishId: "spl-punjabi-31" }, // VEG KOLAHAPURI
    { catId: "dal", dishId: "dal-2" }, // DAL TADKA
  ]);

  const maharashtrianCollection = pickDishes([
    { catId: "thali", dishId: "thali-1" }, // MAHARASHTRIAN THALI
    { catId: "maharashtrian-starter", dishId: "maha-starter-4" }, // KOTHAMBIR VADI
    { catId: "maharashtrian-dishes", dishId: "maha-6" }, // PITHLA BHAKRI TAT
    { catId: "maharashtrian-dishes", dishId: "maha-8" }, // MASWADI TAT
  ]);

  const chineseCollection = pickDishes([
    { catId: "chinese-starter", dishId: "chinese-1" }, // PANEER CHILLI
    { catId: "noodles-and-rice", dishId: "noodles-1" }, // VEG HAKKA NOODLES
    { catId: "chinese-starter", dishId: "chinese-7" }, // VEG MANCHURIAN
    { catId: "noodles-and-rice", dishId: "noodles-5" }, // VEG TRIPLE SCHEZ. RICE
  ]);

  const thaliCat = findCategory("thali");
  const thaliItems = thaliCat?.items.filter((i) => i.available !== false) || [];

  const jumpToCategory = (catId: string) => {
    onSelectCategory(catId);
    document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
  };

  const galleryPreview = [
    { src: "/images/paneer-butter-masala.webp", labelEn: "PANEER BUTTER MASALA", labelMr: "पनीर बटर मसाला" },
    { src: "/images/maharashtrian-thali.webp", labelEn: "MAHARASHTRIAN THALI", labelMr: "महाराष्ट्रीयन थाळी" },
    { src: "/images/paneer-tikka-masala.webp", labelEn: "PANEER TIKKA MASALA", labelMr: "पनीर टिक्का मसाला" },
    { src: "/images/veg-bryani.webp", labelEn: "VEG BRYANI", labelMr: "व्हेज बिर्याणी" },
    { src: "/images/veg-hakka-noodles.webp", labelEn: "VEG HAKKA NOODLES", labelMr: "व्हेज हक्का नूडल्स" },
    { src: "/images/aloo-paratha.webp", labelEn: "ALOO PARATHA", labelMr: "आलू पराठा" },
  ];

  const experiencePillars = [
    {
      icon: Leaf,
      titleEn: "100% Pure Vegetarian Kitchen",
      titleMr: "१००% शुद्ध शाकाहारी स्वयंपाकघर",
      descEn:
        "Every curry, thali, snack, and starter on the Jeevan Restaurant menu is prepared fresh in a vegetarian kitchen.",
      descMr:
        "जीवन रेस्टॉरंटमधील प्रत्येक भाजी, थाळी, स्नॅक्स आणि स्टार्टर ताजे व शुद्ध शाकाहारी पद्धतीने तयार केले जातात.",
    },
    {
      icon: ShieldCheck,
      titleEn: "Original Printed Menu Prices",
      titleMr: "मूळ मेनू कार्डनुसार अचूक दर",
      descEn:
        "Transparent pricing with every English name, Marathi name, portion option, and ON MRP label matching our restaurant menu.",
      descMr:
        "सर्व मराठी व इंग्रजी पदार्थांची नावे, फुल/हाफ पर्याय आणि दर मूळ मेनू कार्डप्रमाणेच पारदर्शक आहेत.",
    },
    {
      icon: QrCode,
      titleEn: "Instant Contactless QR Menu",
      titleMr: "त्वरित क्यूआर डिजिटल मेनू",
      descEn:
        "Scan at your table on Android or iPhone — browse effortlessly in Marathi or English with zero app downloads.",
      descMr:
        "टेबलवरून मोबाईलने स्कॅन करा आणि मराठी किंवा इंग्रजीमध्ये सहज मेनू पहा — कोणतेही अ‍ॅप न घेता.",
    },
    {
      icon: MessageCircle,
      titleEn: "Direct WhatsApp Table Ordering",
      titleMr: "थेट व्हॉट्सअ‍ॅप टेबल ऑर्डरिंग",
      descEn:
        "Build your order cart, enter your table number, and send your formatted order summary directly to 093594 81210.",
      descMr:
        "तुमचे आवडते पदार्थ निवडा, टेबल क्रमांक टाका आणि थेट 093594 81210 वर व्हॉट्सअ‍ॅप ऑर्डर पाठवा.",
    },
  ];

  return (
    <div id="collections" className="bg-cream-100 dark:bg-charcoal-950 transition-colors">
      {/* SECTION 3: MOST POPULAR / SIGNATURE DISHES */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{lang === "en" ? "House Highlights" : "खास निवडक पदार्थ"}</span>
              </div>
              <h2
                className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en" ? "Most Popular Dishes" : "सर्वाधिक आवडते पदार्थ"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => jumpToCategory("all")}
              className="inline-flex items-center gap-2 text-sm font-semibold text-forest-800 dark:text-gold-300 hover:gap-3 transition-all cursor-pointer"
            >
              <span className={lang === "mr" ? "font-marathi" : ""}>
                {lang === "en" ? "Explore Full Menu" : "संपूर्ण मेनू पहा"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {signatureDishes.map(({ item, category }) => (
              <ShowcaseDishCard key={item.id} item={item} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: PUNJABI FOOD COLLECTION */}
      <section className="py-16 sm:py-20 bg-cream-200/60 dark:bg-charcoal-900/60 border-y border-gold-500/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
                {lang === "en" ? "Rich North Indian Curries" : "स्वादिष्ट पंजाबी खजिना"}
              </span>
              <h2
                className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en" ? "Punjabi Food Collection" : "पंजाबी डिशेस संग्रह"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => jumpToCategory("spl-punjabi-dishes")}
              className="inline-flex items-center gap-2 rounded-full border border-forest-900/20 dark:border-gold-500/35 px-5 py-2 text-xs font-semibold text-forest-900 dark:text-gold-300 hover:bg-forest-900 hover:text-gold-300 transition-all cursor-pointer"
            >
              <span className={lang === "mr" ? "font-marathi" : ""}>
                {lang === "en" ? "All Punjabi Dishes" : "सर्व पंजाबी डिशेस"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {punjabiCollection.map(({ item, category }) => (
              <ShowcaseDishCard key={item.id} item={item} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: MAHARASHTRIAN SPECIAL COLLECTION */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
                {lang === "en" ? "Authentic Regional Flavours" : "अस्सल मराठी चव"}
              </span>
              <h2
                className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en"
                  ? "Maharashtrian Special Collection"
                  : "महाराष्ट्रीयन स्पेशल संग्रह"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => jumpToCategory("maharashtrian-dishes")}
              className="inline-flex items-center gap-2 rounded-full border border-forest-900/20 dark:border-gold-500/35 px-5 py-2 text-xs font-semibold text-forest-900 dark:text-gold-300 hover:bg-forest-900 hover:text-gold-300 transition-all cursor-pointer"
            >
              <span className={lang === "mr" ? "font-marathi" : ""}>
                {lang === "en" ? "All Maharashtrian Dishes" : "सर्व महाराष्ट्रीयन डिशेस"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {maharashtrianCollection.map(({ item, category }) => (
              <ShowcaseDishCard key={item.id} item={item} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: CHINESE FOOD COLLECTION */}
      <section className="py-16 sm:py-20 bg-cream-200/60 dark:bg-charcoal-900/60 border-y border-gold-500/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
                {lang === "en" ? "Wok-Tossed Starters & Noodles" : "चटपटीत चायनीज"}
              </span>
              <h2
                className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en" ? "Chinese Food Collection" : "चायनीज फूड संग्रह"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => jumpToCategory("chinese-starter")}
              className="inline-flex items-center gap-2 rounded-full border border-forest-900/20 dark:border-gold-500/35 px-5 py-2 text-xs font-semibold text-forest-900 dark:text-gold-300 hover:bg-forest-900 hover:text-gold-300 transition-all cursor-pointer"
            >
              <span className={lang === "mr" ? "font-marathi" : ""}>
                {lang === "en" ? "All Chinese Dishes" : "सर्व चायनीज पदार्थ"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {chineseCollection.map(({ item, category }) => (
              <ShowcaseDishCard key={item.id} item={item} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: SPECIAL THALI COLLECTION */}
      {thaliCat && thaliItems.length > 0 && (
        <section className="py-16 sm:py-24 bg-forest-950 text-cream-50 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 top-0 h-96 w-96 rounded-full bg-gold-500/10 blur-[120px]" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-forest-900/80 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
                <Sparkles className="h-3.5 w-3.5" />
                {lang === "en" ? "Complete Royal Meals" : "संपूर्ण शाकाहारी थाळी"}
              </span>
              <h2
                className={`mt-4 text-3xl sm:text-5xl font-bold text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en" ? "Special Thali Collection" : "स्पेशल थाळी संग्रह"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {thaliItems.map((thali) => {
                const media = getDishMedia(thali, thaliCat);
                return (
                  <motion.div
                    key={thali.id}
                    whileHover={{ y: -6 }}
                    className="group overflow-hidden rounded-[28px] border border-gold-500/40 bg-forest-900/80 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                  >
                    <div
                      onClick={() => openDishDetail(thali, thaliCat)}
                      className="relative cursor-pointer"
                    >
                      <DishPhotoFrame
                        media={media}
                        titleEn={thali.en}
                        titleMr={thali.mr}
                        lang={lang}
                      />
                      <div className="absolute bottom-4 right-4 rounded-2xl bg-gold-500 px-4 py-2 text-lg font-bold text-forest-950 shadow-lg">
                        ₹{thali.priceDisplay}
                      </div>
                    </div>
                    <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3
                          className={`text-2xl font-bold text-cream-50 ${
                            lang === "mr" ? "font-marathi" : "font-serif"
                          }`}
                        >
                          {lang === "en" ? thali.en : thali.mr}
                        </h3>
                        <p
                          className={`text-sm text-gold-300 mt-0.5 ${
                            lang === "en" ? "font-marathi" : ""
                          }`}
                        >
                          {lang === "en" ? thali.mr : thali.en}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDishDetail(thali, thaliCat)}
                          className="rounded-full border border-gold-500/45 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/15 cursor-pointer"
                        >
                          {lang === "en" ? "Details" : "माहिती"}
                        </button>
                        <button
                          type="button"
                          onClick={() => addItem(thali, thaliCat.en, thaliCat.mr)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-5 py-2.5 text-xs font-bold text-forest-950 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{lang === "en" ? "Add to Cart" : "ऑर्डर करा"}</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 8: RESTAURANT PHOTO GALLERY PREVIEW */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
                <Camera className="h-3.5 w-3.5" />
                <span>{lang === "en" ? "Visual Showcase" : "छायाचित्र दालन"}</span>
              </div>
              <h2
                className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi-display" : "font-serif"
                }`}
              >
                {lang === "en" ? "Restaurant Photo Gallery" : "रेस्टॉरंट फोटो गॅलरी"}
              </h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-2.5 text-xs font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 transition-all"
            >
              <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
                {lang === "en" ? "Open Full Gallery" : "संपूर्ण गॅलरी पहा"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {galleryPreview.map((photo) => (
              <Link
                key={photo.src}
                href="/gallery"
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-gold-500/25 bg-forest-950 shadow-md"
              >
                <img
                  src={withBasePath(photo.src)}
                  alt={photo.labelEn}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                <div className="absolute bottom-3 left-3 right-3">
                  <p
                    className={`text-xs sm:text-sm font-semibold text-cream-50 ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en" ? photo.labelEn : photo.labelMr}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-[#66776d] dark:text-cream-200/60">
            {lang === "en"
              ? "Note: Food visuals shown above are illustrative culinary photography. Authentic restaurant interior photos can be added anytime via the Photo Gallery."
              : "टीप: वरील खाद्यपदार्थांची छायाचित्रे प्रातिनिधिक आहेत."}
          </p>
        </div>
      </section>

      {/* SECTION 9: CUSTOMER EXPERIENCE SECTION (No invented testimonials!) */}
      <section className="py-16 sm:py-20 bg-cream-200/70 dark:bg-charcoal-900/80 border-t border-gold-500/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600 dark:text-gold-400">
              {lang === "en" ? "The Jeevan Experience" : "आमची सेवा"}
            </span>
            <h2
              className={`mt-2 text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
                lang === "mr" ? "font-marathi-display" : "font-serif"
              }`}
            >
              {lang === "en" ? "Designed for Effortless Dining" : "उत्तम आणि सहज जेवणाचा अनुभव"}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {experiencePillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.titleEn}
                  className="rounded-3xl border border-gold-500/25 bg-white dark:bg-charcoal-950 p-6 shadow-sm"
                >
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-900 text-gold-300 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3
                    className={`text-lg font-bold text-forest-900 dark:text-cream-50 ${
                      lang === "mr" ? "font-marathi" : "font-serif"
                    }`}
                  >
                    {lang === "en" ? pillar.titleEn : pillar.titleMr}
                  </h3>
                  <p
                    className={`mt-2 text-xs sm:text-sm leading-relaxed text-[#526359] dark:text-cream-200/75 ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en" ? pillar.descEn : pillar.descMr}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
