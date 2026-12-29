"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Phone, ArrowUp } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function FloatingUtilities() {
  const { lang, restaurant, totalItems, isCartOpen } = useApp();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const whatsappUrl = `https://wa.me/${restaurant.whatsappInternational}?text=${encodeURIComponent(
    lang === "mr"
      ? "नमस्कार जीवन रेस्टॉरंट, मला माहिती/ऑर्डरसाठी संपर्क साधायचा आहे."
      : "Hello Jeevan Restaurant, I would like to connect regarding an order."
  )}`;

  // Lift floating buttons when bottom cart bar is visible
  const bottomOffset = totalItems > 0 && !isCartOpen ? "bottom-24" : "bottom-5";

  return (
    <div
      className={`fixed right-4 ${bottomOffset} z-30 flex flex-col items-end gap-2.5 transition-all duration-300`}
    >
      <AnimatePresence>
        {showTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-500/45 bg-forest-950/90 text-gold-300 shadow-lg backdrop-blur-md hover:bg-gold-500 hover:text-forest-950 active:scale-90 transition-all cursor-pointer"
            title={lang === "en" ? "Back to top" : "वर जा"}
            aria-label="Back to top"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      <a
        href={`tel:${restaurant.phoneTel}`}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/60 bg-forest-900 text-gold-300 shadow-[0_10px_28px_rgba(6,24,16,0.4)] hover:bg-gold-500 hover:text-forest-950 hover:scale-105 active:scale-95 transition-all"
        title={lang === "en" ? `Call ${restaurant.phoneDisplay}` : `कॉल करा ${restaurant.phoneDisplay}`}
        aria-label="Call Jeevan Restaurant"
      >
        <Phone className="h-5 w-5" />
      </a>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-[0_12px_32px_rgba(16,185,129,0.45)] hover:scale-105 active:scale-95 transition-all"
        title={lang === "en" ? "Order on WhatsApp" : "व्हॉट्सअ‍ॅप ऑर्डर"}
        aria-label="WhatsApp Jeevan Restaurant"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </div>
  );
}
