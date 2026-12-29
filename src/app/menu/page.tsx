"use client";

import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { MenuSection } from "@/components/MenuSection";
import { ContactSection } from "@/components/ContactSection";
import { CartDrawer } from "@/components/CartDrawer";
import { DishDetailModal } from "@/components/DishDetailModal";
import { FloatingUtilities } from "@/components/FloatingUtilities";

export default function CompleteMenuPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  useEffect(() => {
    const qCat = new URLSearchParams(window.location.search).get("category");
    if (qCat) setActiveCategory(qCat);
  }, []);

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <div className="pt-14">
        <MenuSection
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />
      </div>
      <ContactSection />
      <CartDrawer />
      <DishDetailModal />
      <FloatingUtilities />
    </div>
  );
}
