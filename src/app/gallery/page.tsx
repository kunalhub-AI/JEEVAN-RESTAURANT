"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Maximize2,
  ImageOff,
  Info,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { CartDrawer } from "@/components/CartDrawer";
import { FloatingUtilities } from "@/components/FloatingUtilities";
import { useApp } from "@/context/AppContext";
import { withBasePath } from "@/lib/assetPath";

type GalleryCategory =
  | "all"
  | "interior"
  | "food"
  | "special"
  | "thali"
  | "snacks"
  | "beverages";

interface GalleryItem {
  id: string;
  src: string;
  titleEn: string;
  titleMr: string;
  category: Exclude<GalleryCategory, "all">;
  illustrative: boolean;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "g-1",
    src: "/images/paneer-butter-masala.webp",
    titleEn: "PANEER BUTTER MASALA",
    titleMr: "पनीर बटर मसाला",
    category: "special",
    illustrative: true,
  },
  {
    id: "g-2",
    src: "/images/maharashtrian-thali.webp",
    titleEn: "MAHARASHTRIAN THALI",
    titleMr: "महाराष्ट्रीयन थाळी",
    category: "thali",
    illustrative: true,
  },
  {
    id: "g-3",
    src: "/images/paneer-tikka-masala.webp",
    titleEn: "PANEER TIKKA MASALA",
    titleMr: "पनीर टिक्का मसाला",
    category: "special",
    illustrative: true,
  },
  {
    id: "g-4",
    src: "/images/paneer-kadhai.webp",
    titleEn: "PANEER KADHAI",
    titleMr: "पनीर कढई",
    category: "food",
    illustrative: true,
  },
  {
    id: "g-5",
    src: "/images/veg-kolahapuri.webp",
    titleEn: "VEG KOLAHAPURI",
    titleMr: "व्हेज कोल्हापुरी",
    category: "special",
    illustrative: true,
  },
  {
    id: "g-6",
    src: "/images/dal-tadka.webp",
    titleEn: "DAL TADKA",
    titleMr: "डाळ तडका",
    category: "food",
    illustrative: true,
  },
  {
    id: "g-7",
    src: "/images/veg-bryani.webp",
    titleEn: "VEG BRYANI",
    titleMr: "व्हेज बिर्याणी",
    category: "food",
    illustrative: true,
  },
  {
    id: "g-8",
    src: "/images/paneer-chilli.webp",
    titleEn: "PANEER CHILLI",
    titleMr: "पनीर चिली",
    category: "snacks",
    illustrative: true,
  },
  {
    id: "g-9",
    src: "/images/veg-hakka-noodles.webp",
    titleEn: "VEG HAKKA NOODLES",
    titleMr: "व्हेज हक्का नूडल्स",
    category: "food",
    illustrative: true,
  },
  {
    id: "g-10",
    src: "/images/pav-bhaji.webp",
    titleEn: "PAV BHAJI",
    titleMr: "पाव भाजी",
    category: "snacks",
    illustrative: true,
  },
  {
    id: "g-11",
    src: "/images/kothambir-vadi.webp",
    titleEn: "KOTHAMBIR VADI",
    titleMr: "कोथिंबीर वडी",
    category: "snacks",
    illustrative: true,
  },
  {
    id: "g-12",
    src: "/images/aloo-paratha.webp",
    titleEn: "ALOO PARATHA",
    titleMr: "आलू पराठा",
    category: "food",
    illustrative: true,
  },
  {
    id: "g-13",
    src: "/images/masala-papad.webp",
    titleEn: "MASALA PAPAD",
    titleMr: "मसाला पापड",
    category: "beverages",
    illustrative: true,
  },
];

const CATEGORIES: Array<{ id: GalleryCategory; en: string; mr: string }> = [
  { id: "all", en: "All Photos", mr: "सर्व फोटो" },
  { id: "interior", en: "Restaurant Interior", mr: "रेस्टॉरंट इंटिरियर" },
  { id: "food", en: "Food Photography", mr: "फूड फोटोग्राफी" },
  { id: "special", en: "Special Dishes", mr: "स्पेशल डिशेस" },
  { id: "thali", en: "Thali Collection", mr: "थाळी संग्रह" },
  { id: "snacks", en: "Snacks", mr: "स्नॅक्स" },
  { id: "beverages", en: "Beverages", mr: "पेय" },
];

export default function GalleryPage() {
  const { lang } = useApp();
  const [activeCat, setActiveCat] = useState<GalleryCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems =
    activeCat === "all"
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === activeCat);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visibleItems.length) % visibleItems.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, visibleItems.length]);

  const currentItem =
    lightboxIndex !== null ? visibleItems[lightboxIndex] : null;

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950 transition-colors">
      <Navbar />

      {/* Header Banner */}
      <section className="bg-forest-950 text-cream-50 pt-28 pb-16 px-4 sm:px-6 lg:px-8 border-b border-gold-500/20">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-400 mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "Back to Home" : "मुख्यपृष्ठावर जा"}</span>
          </Link>

          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-forest-900 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300 ml-4">
            <Camera className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "Photo Gallery" : "फोटो गॅलरी"}</span>
          </div>

          <h1
            className={`mt-4 text-3xl sm:text-5xl font-bold text-cream-50 ${
              lang === "mr" ? "font-marathi-display" : "font-serif"
            }`}
          >
            {lang === "en"
              ? "Jeevan Restaurant Gallery"
              : "जीवन रेस्टॉरंट फोटो गॅलरी"}
          </h1>

          <p
            className={`mt-3 max-w-2xl text-sm text-cream-200/75 ${
              lang === "mr" ? "font-marathi" : ""
            }`}
          >
            {lang === "en"
              ? "Explore our culinary showcase across Punjabi specialties, authentic Maharashtrian thalis, crispy snacks, and accompaniments. Click any photograph for full-screen viewing."
              : "पंजाबी स्पेशल डिशेस, अस्सल महाराष्ट्रीयन थाळी, कुरकुरीत स्नॅक्स आणि बरेच काही पहा. मोठ्या स्वरूपात पाहण्यासाठी कोणत्याही फोटोवर क्लिक करा."}
          </p>
        </div>
      </section>

      {/* Gallery Filter & Grid */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {/* Transparency Notice */}
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-4 text-xs text-[#4f5f54] dark:text-cream-200/80">
            <Info className="h-4 w-4 text-gold-600 dark:text-gold-400 shrink-0 mt-0.5" />
            <p className={lang === "mr" ? "font-marathi text-sm" : ""}>
              {lang === "en"
                ? "Transparency Notice: Food photographs below are illustrative culinary representations of dishes on the Jeevan Restaurant menu. Authentic restaurant interior photographs should be uploaded directly by restaurant management so guests always see genuine dining room photos."
                : "सूचना: खालील खाद्यपदार्थांची छायाचित्रे प्रातिनिधिक आहेत. रेस्टॉरंटचे मूळ इंटिरियर फोटो व्यवस्थापनाद्वारे थेट जोडले जाऊ शकतात."}
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8">
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCat(cat.id);
                    setLightboxIndex(null);
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-gold-500 to-gold-400 text-forest-950 shadow-sm"
                      : "bg-white dark:bg-charcoal-900 border border-cream-300 dark:border-gold-500/25 text-forest-900 dark:text-cream-100 hover:border-gold-500"
                  }`}
                >
                  <span className={lang === "mr" ? "font-marathi" : ""}>
                    {lang === "en" ? cat.en : cat.mr}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Restaurant Interior Authentic Placeholder */}
          {activeCat === "interior" ? (
            <div className="rounded-3xl border-2 border-dashed border-gold-500/40 bg-white dark:bg-charcoal-900 p-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-forest-900/10 dark:bg-gold-500/15 text-forest-900 dark:text-gold-300">
                <ImageOff className="h-8 w-8" />
              </div>
              <h2
                className={`text-2xl font-bold text-forest-900 dark:text-cream-50 ${
                  lang === "mr" ? "font-marathi" : "font-serif"
                }`}
              >
                {lang === "en"
                  ? "Authentic Restaurant Interior Photos Coming Soon"
                  : "रेस्टॉरंटचे मूळ इंटिरियर फोटो लवकरच येत आहेत"}
              </h2>
              <p className="mt-2 max-w-lg mx-auto text-xs sm:text-sm text-[#54645a] dark:text-cream-200/75">
                {lang === "en"
                  ? "We never display AI-generated rooms as real restaurant interiors. Original photographs of Jeevan Restaurant's dining hall and ambiance can be added here once provided."
                  : "आम्ही बनावट इंटिरियर फोटो दाखवत नाही. जीवन रेस्टॉरंटचे मूळ फोटो उपलब्ध झाल्यावर येथे जोडले जातील."}
              </p>
            </div>
          ) : (
            /* Responsive Masonry-style Grid */
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
              {visibleItems.map((item, idx) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative break-inside-avoid overflow-hidden rounded-3xl border border-gold-500/25 bg-forest-950 shadow-md hover:shadow-2xl transition-shadow cursor-pointer"
                >
                  <img
                    src={withBasePath(item.src)}
                    alt={item.titleEn}
                    loading="lazy"
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                  <div className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-forest-950/70 border border-gold-400/40 text-gold-300 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-md">
                    <Maximize2 className="h-4 w-4" />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <p
                      className={`text-sm sm:text-base font-bold text-cream-50 ${
                        lang === "mr" ? "font-marathi" : "font-serif tracking-wide"
                      }`}
                    >
                      {lang === "en" ? item.titleEn : item.titleMr}
                    </p>
                    <p className="text-[11px] text-gold-300/85 mt-0.5">
                      {lang === "en" ? item.titleMr : item.titleEn} •{" "}
                      {lang === "en" ? "Illustrative" : "प्रातिनिधिक"}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Full-Screen Lightbox */}
      <AnimatePresence>
        {currentItem && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-md p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-forest-900/80 border border-gold-500/40 text-cream-50 hover:bg-gold-500 hover:text-forest-950 cursor-pointer"
              aria-label="Close lightbox"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + visibleItems.length) % visibleItems.length
                );
              }}
              className="absolute left-3 sm:left-6 flex h-11 w-11 items-center justify-center rounded-full bg-forest-900/80 border border-gold-500/40 text-gold-300 hover:bg-gold-500 hover:text-forest-950 cursor-pointer"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              key={currentItem.id}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full text-center"
            >
              <img
                src={withBasePath(currentItem.src)}
                alt={currentItem.titleEn}
                className="mx-auto max-h-[75vh] w-auto rounded-2xl border border-gold-500/40 shadow-2xl object-contain"
              />
              <h3 className="mt-4 font-serif text-xl sm:text-2xl font-bold text-gold-300">
                {lang === "en" ? currentItem.titleEn : currentItem.titleMr}
              </h3>
              <p className="text-xs text-cream-200/75 mt-1">
                {lang === "en" ? currentItem.titleMr : currentItem.titleEn} (
                {lightboxIndex + 1} / {visibleItems.length})
              </p>
            </motion.div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % visibleItems.length);
              }}
              className="absolute right-3 sm:right-6 flex h-11 w-11 items-center justify-center rounded-full bg-forest-900/80 border border-gold-500/40 text-gold-300 hover:bg-gold-500 hover:text-forest-950 cursor-pointer"
              aria-label="Next image"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ContactSection />
      <CartDrawer />
      <FloatingUtilities />
    </div>
  );
}
