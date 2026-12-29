"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShoppingBag,
  QrCode,
  Phone,
  Menu as MenuIcon,
  X,
  Sun,
  Moon,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { JeevanLogo } from "./JeevanLogo";

export function Navbar() {
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    totalItems,
    restaurant,
    customer,
    validatedTable,
    setIsCartOpen,
    setIsQrOpen,
  } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { href: "/", en: "Home", mr: "मुख्यपृष्ठ" },
    { href: "/menu", en: "Menu", mr: "मेनू" },
    { href: "/categories", en: "Categories", mr: "विभाग" },
    { href: "/reservations", en: "Reservations", mr: "टेबल बुकिंग" },
    { href: "/track", en: "Track Order", mr: "ऑर्डर ट्रॅक" },
    { href: "/gallery", en: "Gallery", mr: "गॅलरी" },
    { href: "/about", en: "About", mr: "आमच्याबद्दल" },
    { href: "/contact", en: "Contact", mr: "संपर्क" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-forest-950/95 backdrop-blur-xl border-b border-gold-500/25 shadow-[0_8px_30px_rgba(0,0,0,0.28)] py-2.5"
          : "bg-forest-950/88 backdrop-blur-md border-b border-gold-500/15 py-3"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Jeevan Restaurant Home">
            <JeevanLogo light />
          </Link>
          {validatedTable && (
            <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              {validatedTable.tableNumber}
            </span>
          )}
        </div>

        {/* Desktop Nav */}
        <nav
          className="hidden xl:flex items-center gap-5"
          aria-label="Main navigation"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-xs font-medium text-cream-100/85 hover:text-gold-300 transition-colors ${
                lang === "mr" ? "font-marathi text-sm" : ""
              }`}
            >
              {lang === "en" ? link.en : link.mr}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Bilingual Switcher: ENGLISH | मराठी */}
          <div
            className="flex items-center rounded-full border border-gold-500/40 bg-forest-900/85 p-0.5 shadow-inner"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`relative rounded-full px-2 sm:px-2.5 py-1 text-[10px] sm:text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                lang === "en"
                  ? "text-forest-950"
                  : "text-cream-100/80 hover:text-gold-300"
              }`}
            >
              {lang === "en" && (
                <motion.span
                  layoutId="lang-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-400 to-gold-500"
                />
              )}
              <span className="relative z-10">EN</span>
            </button>
            <button
              type="button"
              onClick={() => setLang("mr")}
              className={`relative rounded-full px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold font-marathi transition-colors cursor-pointer ${
                lang === "mr"
                  ? "text-forest-950"
                  : "text-cream-100/80 hover:text-gold-300"
              }`}
            >
              {lang === "mr" && (
                <motion.span
                  layoutId="lang-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-400 to-gold-500"
                />
              )}
              <span className="relative z-10">मराठी</span>
            </button>
          </div>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center h-9 w-9 rounded-full border border-gold-500/35 bg-forest-900/75 text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-all cursor-pointer"
            aria-label="Toggle dark and light theme"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          {/* Customer Account / Login */}
          <Link
            href={customer ? "/account" : "/login"}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 bg-forest-900/75 px-3 py-1.5 text-xs font-semibold text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-all"
          >
            <User className="h-3.5 w-3.5" />
            <span className="max-w-[90px] truncate">
              {customer
                ? customer.name.split(" ")[0]
                : lang === "en"
                ? "Sign In"
                : "लॉगिन"}
            </span>
          </Link>

          {/* QR Quick Open */}
          <button
            type="button"
            onClick={() => setIsQrOpen(true)}
            className="hidden md:inline-flex items-center justify-center h-9 w-9 rounded-full border border-gold-500/35 bg-forest-900/75 text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-all cursor-pointer"
            aria-label="Open QR Code"
          >
            <QrCode className="h-4 w-4" />
          </button>

          {/* Cart Button */}
          <Link
            href="/cart"
            onClick={(e) => {
              if (window.location.pathname === "/") {
                e.preventDefault();
                setIsCartOpen(true);
              }
            }}
            className="relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-3 sm:px-4 py-2 text-xs font-bold text-forest-950 shadow-[0_4px_20px_rgba(200,160,73,0.35)] hover:brightness-110 transition-all"
            aria-label="Shopping cart"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className={`hidden sm:inline ${lang === "mr" ? "font-marathi" : ""}`}>
              {lang === "en" ? "Cart" : "कार्ट"}
            </span>
            {totalItems > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-forest-950 px-1.5 text-[11px] font-bold text-gold-300">
                {totalItems}
              </span>
            )}
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="inline-flex xl:hidden items-center justify-center h-9 w-9 rounded-full border border-gold-500/35 bg-forest-900/75 text-cream-50 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <MenuIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileNavOpen && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="xl:hidden mt-2 mx-4 rounded-2xl border border-gold-500/25 bg-forest-950/95 backdrop-blur-xl p-4 shadow-2xl"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileNavOpen(false)}
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium text-cream-100 hover:bg-forest-800/80 hover:text-gold-300 transition-colors ${
                  lang === "mr" ? "font-marathi text-sm" : ""
                }`}
              >
                {lang === "en" ? link.en : link.mr}
              </Link>
            ))}
            <Link
              href={customer ? "/account" : "/login"}
              onClick={() => setMobileNavOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gold-300 bg-forest-900/80"
            >
              {customer
                ? `${lang === "en" ? "My Account" : "माझे खाते"} (${customer.name.split(" ")[0]})`
                : lang === "en"
                ? "Customer Login"
                : "ग्राहक लॉगिन"}
            </Link>
            <Link
              href="/orders"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gold-300 bg-forest-900/80"
            >
              {lang === "en" ? "My Orders" : "माझ्या ऑर्डर्स"}
            </Link>
          </div>
          <div className="mt-3 pt-3 border-t border-gold-500/20 flex items-center gap-2">
            <a
              href={`tel:${restaurant.phoneTel}`}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-gold-500/40 bg-forest-900 px-3 py-2.5 text-xs font-semibold text-gold-300"
            >
              <Phone className="h-3.5 w-3.5" />
              {restaurant.phoneDisplay}
            </a>
            <Link
              href="/checkout"
              onClick={() => setMobileNavOpen(false)}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-3 py-2.5 text-xs font-bold text-forest-950"
            >
              {lang === "en" ? "Checkout" : "चेकआउट"}
            </Link>
          </div>
        </motion.div>
      )}
    </header>
  );
}
