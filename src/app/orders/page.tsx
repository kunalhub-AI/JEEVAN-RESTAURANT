"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package, Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";

export default function OrdersLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderNumber.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/track?order=${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-2xl pt-28 pb-20 px-4 sm:px-6">
        <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-8 sm:p-10 text-center shadow-md">
          <Package className="mx-auto h-10 w-10 text-gold-600 mb-3" />
          <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-50">
            Track Your Order
          </h1>
          <p className="mt-2 text-xs text-[#5a6b60] dark:text-cream-200/75">
            No login required. Enter your order number (e.g. JVN-1001) to check live kitchen status.
          </p>
          <form onSubmit={handleTrack} className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64756b]" />
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="JVN-1001"
                className="w-full rounded-full border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 pl-10 pr-4 py-3 text-sm text-forest-900 dark:text-cream-50 uppercase"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
            >
              Check Status
            </button>
          </form>
          <div className="mt-6 pt-5 border-t border-cream-200 dark:border-gold-500/15">
            <Link
              href="/menu"
              className="text-xs font-semibold text-gold-600 dark:text-gold-400 hover:underline"
            >
              Browse Menu &amp; Order Again →
            </Link>
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
