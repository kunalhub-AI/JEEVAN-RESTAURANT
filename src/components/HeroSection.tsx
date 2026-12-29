"use client";

import React, { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  UtensilsCrossed,
  Phone,
  MessageCircle,
  Sparkles,
  ChevronDown,
  QrCode,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { withBasePath } from "@/lib/assetPath";
import menuData from "@/data/menu.json";

export function HeroSection() {
  const { lang, setIsQrOpen } = useApp();
  const sectionRef = useRef<HTMLElement>(null);

  // Scroll parallax
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const cardMainY = useTransform(scrollYProgress, [0, 1], [0, -55]);
  const cardTopY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const cardBottomY = useTransform(scrollYProgress, [0, 1], [0, -35]);

  // Mouse 3D tilt for desktop
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), {
    stiffness: 160,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 160,
    damping: 22,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const totalDishes = menuData.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0
  );

  const whatsappQuickUrl = `https://wa.me/${menuData.restaurant.whatsappInternational}?text=${encodeURIComponent(
    lang === "mr"
      ? "नमस्कार जीवन रेस्टॉरंट, मला ऑर्डर द्यायची आहे."
      : "Hello Jeevan Restaurant, I would like to place an order."
  )}`;

  return (
    <section
      id="home"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[100svh] overflow-hidden bg-forest-950 text-cream-50 pt-24 pb-16 sm:pt-28 sm:pb-20 flex items-center"
    >
      {/* Ambient Royal Background Layers */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
        <div className="absolute -top-32 -left-24 h-[480px] w-[480px] rounded-full bg-forest-700/35 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 h-[460px] w-[460px] rounded-full bg-gold-500/12 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[340px] w-[340px] rounded-full bg-forest-800/50 blur-[110px]" />
        {/* Subtle geometric gold grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #C8A049 1px, transparent 1px), linear-gradient(to bottom, #C8A049 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Content */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-forest-900/75 px-4 py-1.5 text-xs font-medium tracking-widest uppercase text-gold-300 backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              <span className={lang === "mr" ? "font-marathi tracking-normal text-sm" : ""}>
                {lang === "en"
                  ? "Pure Veg • Authentic Taste • QR Digital Menu"
                  : "शुद्ध शाकाहारी • अस्सल चव • डिजिटल क्यूआर मेनू"}
              </span>
            </motion.div>

            {/* Marathi & English Dual Royal Heading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08 }}
              className="mt-5 font-marathi-display text-2xl sm:text-3xl text-gold-300 font-semibold"
            >
              जीवन रेस्टॉरंट मध्ये आपले हार्दिक स्वागत आहे
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14 }}
              className="mt-2 font-serif text-4xl sm:text-6xl xl:text-[64px] font-bold leading-[1.06] tracking-[0.04em]"
            >
              <span className="gold-shimmer-text">JEEVAN</span>{" "}
              <span className="text-cream-50">RESTAURANT</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.22 }}
              className={`mt-5 max-w-xl mx-auto lg:mx-0 text-sm sm:text-base leading-relaxed text-cream-200/80 ${
                lang === "mr" ? "font-marathi text-base" : ""
              }`}
            >
              {lang === "en"
                ? "Welcome to Jeevan Restaurant — savor authentic Maharashtrian thalis, rich Punjabi paneer specialties, crispy Indo-Chinese starters, and fresh snacks. Browse our official bilingual menu and order directly to your table via WhatsApp."
                : "जीवन रेस्टॉरंटमध्ये आपले स्वागत आहे — अस्सल महाराष्ट्रीयन थाळी, स्वादिष्ट पंजाबी पनीर डिशेस, कुरकुरीत चायनीज स्टार्टर आणि ताज्या स्नॅक्सचा आस्वाद घ्या. आमचा अधिकृत मराठी व इंग्रजी डिजिटल मेनू पहा आणि थेट व्हॉट्सअ‍ॅपवर ऑर्डर करा."}
            </motion.p>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3.5"
            >
              <a
                href="#menu"
                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 px-7 py-3.5 text-sm font-bold text-forest-950 shadow-[0_10px_35px_rgba(200,160,73,0.35)] hover:shadow-[0_14px_45px_rgba(200,160,73,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                <UtensilsCrossed className="h-4 w-4 transition-transform group-hover:rotate-12" />
                <span className={lang === "mr" ? "font-marathi text-base" : ""}>
                  {lang === "en" ? "Explore Menu" : "मेनू पहा"}
                </span>
              </a>

              <a
                href={whatsappQuickUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-6 py-3.5 text-sm font-semibold text-emerald-200 backdrop-blur-md hover:bg-emerald-500/25 hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" />
                <span className={lang === "mr" ? "font-marathi text-base" : ""}>
                  {lang === "en" ? "WhatsApp Order" : "व्हॉट्सअ‍ॅप ऑर्डर"}
                </span>
              </a>

              <a
                href={`tel:${menuData.restaurant.phoneTel}`}
                className="inline-flex items-center justify-center gap-2.5 rounded-full border border-gold-500/40 bg-forest-900/70 px-6 py-3.5 text-sm font-semibold text-gold-300 backdrop-blur-md hover:bg-gold-500/15 hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                <Phone className="h-4 w-4" />
                <span className={lang === "mr" ? "font-marathi text-base" : ""}>
                  {lang === "en" ? "Call Now" : "आता कॉल करा"}
                </span>
              </a>
            </motion.div>

            {/* Quick Trust & Menu Highlights */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="mt-10 grid grid-cols-3 gap-3 sm:gap-5 max-w-lg mx-auto lg:mx-0 border-t border-gold-500/20 pt-6"
            >
              <div>
                <div className="font-serif text-2xl sm:text-3xl font-bold text-gold-300">
                  {menuData.categories.length}
                </div>
                <div
                  className={`text-[11px] sm:text-xs text-cream-200/70 ${
                    lang === "mr" ? "font-marathi" : "uppercase tracking-wider"
                  }`}
                >
                  {lang === "en" ? "Categories" : "विभाग"}
                </div>
              </div>
              <div>
                <div className="font-serif text-2xl sm:text-3xl font-bold text-gold-300">
                  {totalDishes}
                </div>
                <div
                  className={`text-[11px] sm:text-xs text-cream-200/70 ${
                    lang === "mr" ? "font-marathi" : "uppercase tracking-wider"
                  }`}
                >
                  {lang === "en" ? "Original Dishes" : "मूळ पदार्थ"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQrOpen(true)}
                className="text-left group cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-serif text-2xl sm:text-3xl font-bold text-gold-300 group-hover:text-gold-400 transition-colors">
                  <QrCode className="h-6 w-6" />
                  <span>QR</span>
                </div>
                <div
                  className={`text-[11px] sm:text-xs text-cream-200/70 group-hover:text-gold-300 transition-colors ${
                    lang === "mr" ? "font-marathi" : "uppercase tracking-wider"
                  }`}
                >
                  {lang === "en" ? "Table Menu" : "टेबल मेनू"}
                </div>
              </button>
            </motion.div>
          </div>

          {/* Right 3D Floating Food Showcase */}
          <div className="lg:col-span-6 perspective-1200">
            <motion.div
              style={{ rotateX, rotateY }}
              className="preserve-3d relative mx-auto max-w-[520px] h-[380px] sm:h-[460px] lg:h-[520px]"
            >
              {/* Decorative Gold Orbit Ring */}
              <div
                className="pointer-events-none absolute inset-4 rounded-[36px] border border-gold-500/25"
                style={{ transform: "translateZ(-30px)" }}
              />

              {/* Primary Center 3D Food Card */}
              <motion.div
                style={{ y: cardMainY, transform: "translateZ(40px)" }}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-6 sm:inset-x-10 top-6 bottom-10 rounded-[28px] overflow-hidden border border-gold-500/45 shadow-[0_30px_80px_rgba(0,0,0,0.65)] bg-forest-900"
              >
                <img
                  src={withBasePath("/images/maharashtrian-thali.webp")}
                  alt="Maharashtrian Thali at Jeevan Restaurant"
                  className="h-full w-full object-cover scale-105 transition-transform duration-700 hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <span className="inline-block rounded-full bg-gold-500/20 border border-gold-400/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-gold-300 backdrop-blur-sm">
                      {lang === "en" ? "Signature Thali" : "खास थाळी"}
                    </span>
                    <h3
                      className={`mt-1 text-lg sm:text-xl font-bold text-cream-50 ${
                        lang === "mr" ? "font-marathi" : "font-serif tracking-wide"
                      }`}
                    >
                      {lang === "en" ? "MAHARASHTRIAN THALI" : "महाराष्ट्रीयन थाळी"}
                    </h3>
                  </div>
                  <div className="rounded-xl bg-forest-950/85 border border-gold-500/40 px-3 py-1.5 text-sm font-bold text-gold-300 backdrop-blur-md">
                    ₹200
                  </div>
                </div>
              </motion.div>

              {/* Floating Top-Right 3D Card: Punjabi Paneer */}
              <motion.div
                style={{ y: cardTopY, transform: "translateZ(80px)" }}
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 5.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -right-1 sm:-right-4 top-0 w-36 sm:w-48 rounded-2xl overflow-hidden border border-gold-400/50 bg-forest-900 shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
              >
                <div className="h-24 sm:h-32 overflow-hidden">
                  <img
                    src={withBasePath("/images/paneer-kadhai.webp")}
                    alt="Spl. Punjabi Paneer Dishes"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2.5 bg-forest-950/92 backdrop-blur-md">
                  <p
                    className={`text-[11px] sm:text-xs font-semibold text-gold-300 truncate ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en" ? "PANEER KADHAI" : "पनीर कढई"}
                  </p>
                  <p className="text-[11px] text-cream-200/75 font-medium">₹150</p>
                </div>
              </motion.div>

              {/* Floating Bottom-Left 3D Card: Chinese Starter */}
              <motion.div
                style={{ y: cardBottomY, transform: "translateZ(75px)" }}
                animate={{ y: [0, 8, 0] }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.6,
                }}
                className="absolute -left-1 sm:-left-4 bottom-0 w-36 sm:w-48 rounded-2xl overflow-hidden border border-gold-400/50 bg-forest-900 shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
              >
                <div className="h-24 sm:h-32 overflow-hidden">
                  <img
                    src={withBasePath("/images/paneer-chilli.webp")}
                    alt="Chinese Starters"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2.5 bg-forest-950/92 backdrop-blur-md">
                  <p
                    className={`text-[11px] sm:text-xs font-semibold text-gold-300 truncate ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en" ? "PANEER CHILLI" : "पनीर चिली"}
                  </p>
                  <p className="text-[11px] text-cream-200/75 font-medium">₹150</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Scroll Down Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-10 hidden sm:flex justify-center"
        >
          <a
            href="#popular"
            className="inline-flex flex-col items-center gap-1 text-gold-300/70 hover:text-gold-300 transition-colors"
            aria-label="Scroll to specialties"
          >
            <span className="text-[10px] uppercase tracking-[0.26em]">
              {lang === "en" ? "Discover" : "पुढे पहा"}
            </span>
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            >
              <ChevronDown className="h-4 w-4" />
            </motion.div>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
