"use client";

import React, { useState } from "react";
import { JeevanLoader } from "@/components/JeevanLoader";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { PopularCategories } from "@/components/PopularCategories";
import { FoodCollections } from "@/components/FoodCollections";
import { MenuSection } from "@/components/MenuSection";
import { QrCodeSection } from "@/components/QrCodeSection";
import { ContactSection } from "@/components/ContactSection";
import { CartDrawer } from "@/components/CartDrawer";
import { DishDetailModal } from "@/components/DishDetailModal";
import { FloatingUtilities } from "@/components/FloatingUtilities";

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  return (
    <main className="min-h-screen bg-cream-100 dark:bg-charcoal-950 overflow-x-hidden transition-colors">
      <JeevanLoader />
      <Navbar />
      {/* 1. Hero Food Showcase */}
      <HeroSection />
      {/* 2. Restaurant Specialties */}
      <PopularCategories onSelectCategory={setActiveCategory} />
      {/* 3-9. Popular Dishes, Punjabi, Maharashtrian, Chinese, Special Thali, Gallery Preview & Customer Experience */}
      <FoodCollections onSelectCategory={setActiveCategory} />
      {/* Complete Bilingual Interactive Digital Menu */}
      <MenuSection
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />
      {/* Contactless QR Menu System */}
      <QrCodeSection />
      {/* 10. Contact and Location */}
      <ContactSection />
      {/* Interactive Overlays & Floating Utilities */}
      <CartDrawer />
      <DishDetailModal />
      <FloatingUtilities />
    </main>
  );
}
