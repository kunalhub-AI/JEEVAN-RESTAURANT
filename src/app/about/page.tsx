"use client";

import React from "react";
import Link from "next/link";
import { Leaf, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function AboutPage() {
  const { lang, websiteSettings, restaurant, categories } = useApp();
  const totalDishes = categories.reduce((s, c) => s + c.items.length, 0);

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <div className="rounded-3xl border border-gold-500/35 bg-forest-950 text-cream-50 p-8 sm:p-12 shadow-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
            {lang === "en" ? "Our Heritage" : "आमची ओळख"}
          </span>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-cream-50">
            {lang === "en" ? restaurant.nameEn : restaurant.nameMr}
          </h1>
          <p className="mt-5 text-sm sm:text-base leading-relaxed text-cream-200/85">
            {lang === "en"
              ? websiteSettings.about_en ||
                "Jeevan Restaurant brings together authentic homestyle Maharashtrian specialties, royal North Indian Punjabi paneer curries, freshly baked tandoori breads, and crisp Indo-Chinese favourites prepared fresh in a 100% pure vegetarian kitchen."
              : websiteSettings.about_mr ||
                "जीवन रेस्टॉरंटमध्ये अस्सल घरगुती महाराष्ट्रीयन पदार्थ, रॉयल पंजाबी पनीर डिशेस आणि कुरकुरीत चायनीज स्टार्टर्स १००% शुद्ध शाकाहारी स्वयंपाकघरात ताजे तयार केले जातात."}
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-gold-500/30 bg-forest-900/80 p-5">
              <Leaf className="h-6 w-6 text-emerald-400 mb-2" />
              <div className="font-bold text-gold-300">100% Pure Vegetarian</div>
              <p className="mt-1 text-xs text-cream-200/75">
                Every dish is prepared fresh in a dedicated vegetarian kitchen.
              </p>
            </div>
            <div className="rounded-2xl border border-gold-500/30 bg-forest-900/80 p-5">
              <UtensilsCrossed className="h-6 w-6 text-gold-400 mb-2" />
              <div className="font-bold text-gold-300">
                {totalDishes} Authentic Dishes
              </div>
              <p className="mt-1 text-xs text-cream-200/75">
                Across {categories.length} traditional Maharashtrian, Punjabi &amp; Indo-Chinese categories.
              </p>
            </div>
            <div className="rounded-2xl border border-gold-500/30 bg-forest-900/80 p-5">
              <ShieldCheck className="h-6 w-6 text-gold-400 mb-2" />
              <div className="font-bold text-gold-300">Original Printed Prices</div>
              <p className="mt-1 text-xs text-cream-200/75">
                Transparent bilingual English &amp; Marathi menu pricing.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/menu"
              className="rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-7 py-3 text-xs font-bold text-forest-950"
            >
              Explore Full Menu
            </Link>
            <Link
              href="/reservations"
              className="rounded-full border border-gold-500/45 px-7 py-3 text-xs font-bold text-gold-300"
            >
              Book a Table
            </Link>
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
