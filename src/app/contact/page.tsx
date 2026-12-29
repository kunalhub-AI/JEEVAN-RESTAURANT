"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { QrCodeSection } from "@/components/QrCodeSection";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function ContactPage() {
  const { restaurant } = useApp();

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <section className="pt-28 pb-12 px-4 text-center max-w-3xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
          Direct Enquiries &amp; Bookings
        </span>
        <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50">
          Contact {restaurant.nameEn}
        </h1>
        <p className="mt-3 text-sm text-[#5a6b60] dark:text-cream-200/75">
          Call {restaurant.phoneDisplay}, connect on WhatsApp, or reserve a table online.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href={`tel:${restaurant.phoneTel}`}
            className="rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
          >
            Call {restaurant.phoneDisplay}
          </a>
          <Link
            href="/reservations"
            className="rounded-full border border-forest-900/30 dark:border-gold-500/40 px-6 py-3 text-xs font-bold text-forest-900 dark:text-gold-300"
          >
            Book a Table
          </Link>
        </div>
      </section>
      <QrCodeSection />
      <ContactSection />
    </div>
  );
}
