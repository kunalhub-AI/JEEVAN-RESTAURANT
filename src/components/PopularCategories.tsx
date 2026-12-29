"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { withBasePath } from "@/lib/assetPath";

interface PopularCategoriesProps {
  onSelectCategory: (categoryId: string) => void;
}

const CATEGORY_IMAGES: Record<string, string> = {
  "spl-punjabi-dishes": "/images/paneer-butter-masala.webp",
  "maharashtrian-dishes": "/images/maharashtrian-thali.webp",
  "chinese-starter": "/images/paneer-chilli.webp",
  thali: "/images/maharashtrian-thali.webp",
  "punjabi-dishes": "/images/veg-kolahapuri.webp",
  snacks: "/images/kothambir-vadi.webp",
};

export function PopularCategories({ onSelectCategory }: PopularCategoriesProps) {
  const { lang, categories } = useApp();
  const featured = categories.filter((c) => c.featured);

  return (
    <section
      id="popular"
      className="relative py-20 sm:py-24 bg-cream-100 dark:bg-charcoal-950 transition-colors"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Restaurant Specialties Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-cream-200/80 dark:bg-forest-900 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-forest-800 dark:text-gold-300">
            <Sparkles className="h-3.5 w-3.5 text-gold-600 dark:text-gold-400" />
            <span className={lang === "mr" ? "font-marathi tracking-normal text-sm" : ""}>
              {lang === "en" ? "Restaurant Specialties" : "रेस्टॉरंटची वैशिष्ट्ये"}
            </span>
          </div>

          <h2
            className={`mt-4 text-3xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50 ${
              lang === "mr" ? "font-marathi-display" : "font-serif"
            }`}
          >
            {lang === "en"
              ? "Crafted with Tradition, Served with Warmth"
              : "परंपरेची चव, आपुलकीची सेवा"}
          </h2>

          <p
            className={`mt-4 text-sm sm:text-base leading-relaxed text-[#46564c] dark:text-cream-200/75 ${
              lang === "mr" ? "font-marathi text-base" : ""
            }`}
          >
            {lang === "en"
              ? "At Jeevan Restaurant, every dish is prepared fresh — from comforting Maharashtrian Pithla Bhakri and Maswadi Tat to royal Punjabi Paneer curries, crispy starters, and wholesome vegetarian thalis."
              : "जीवन रेस्टॉरंटमध्ये प्रत्येक पदार्थ ताजा आणि चविष्ट बनवला जातो — अस्सल महाराष्ट्रीयन पिठल भाकरी आणि मासवडी ताटापासून ते रॉयल पंजाबी पनीर डिशेस, कुरकुरीत स्टार्टर आणि संपूर्ण शाकाहारी थाळीपर्यंत."}
          </p>
        </motion.div>

        {/* Specialties Grid */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((cat, idx) => (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(cat.id);
                const el = document.getElementById("menu");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.06 }}
              whileHover={{ y: -8, scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              className="group relative overflow-hidden rounded-3xl border border-gold-500/30 bg-forest-900 text-left shadow-[0_14px_40px_rgba(10,36,25,0.14)] hover:shadow-[0_24px_60px_rgba(10,36,25,0.28)] transition-shadow cursor-pointer"
            >
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={withBasePath(CATEGORY_IMAGES[cat.id] || "/images/paneer-kadhai.webp")}
                  alt={cat.en}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/45 to-transparent" />
                <div className="absolute top-3.5 right-3.5 rounded-full border border-gold-400/40 bg-forest-950/75 px-3 py-1 text-[11px] font-semibold text-gold-300 backdrop-blur-md">
                  {cat.items.length} {lang === "en" ? "Dishes" : "पदार्थ"}
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <h3
                  className={`text-xl font-bold text-cream-50 group-hover:text-gold-300 transition-colors ${
                    lang === "mr" ? "font-marathi" : "font-serif tracking-wide"
                  }`}
                >
                  {lang === "en" ? cat.en : cat.mr}
                </h3>
                <p
                  className={`mt-0.5 text-xs text-gold-300/80 ${
                    lang === "en" ? "font-marathi" : "tracking-wide uppercase"
                  }`}
                >
                  {lang === "en" ? cat.mr : cat.en}
                </p>
                <p
                  className={`mt-2.5 text-xs sm:text-sm text-cream-200/75 line-clamp-2 ${
                    lang === "mr" ? "font-marathi" : ""
                  }`}
                >
                  {lang === "en" ? cat.descriptionEn : cat.descriptionMr}
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-400 group-hover:gap-2.5 transition-all">
                  <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
                    {lang === "en" ? "View Dishes" : "पदार्थ पहा"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
