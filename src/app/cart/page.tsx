"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Plus, Minus, Trash2, Tag, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function ShoppingCartPage() {
  const {
    lang,
    cartList,
    subtotal,
    hasMrpItems,
    addItem,
    decrementItem,
    removeItem,
    clearCart,
    activeOffers,
  } = useApp();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponErr, setCouponErr] = useState("");

  const handleApplyCoupon = async (codeToTest?: string) => {
    const code = (codeToTest || couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponErr("");
    try {
      const res = await fetch("/api/v1/public/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponErr(data?.error || "Invalid offer code.");
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
        });
        setCouponInput(data.code);
      }
    } catch {
      setCouponErr("Unable to validate coupon.");
    }
  };

  const finalTotal = Math.max(
    0,
    subtotal - (appliedCoupon?.discountAmount || 0)
  );

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
            {lang === "en" ? "Shopping Cart" : "शॉपिंग कार्ट"}
          </h1>
          {cartList.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>

        {cartList.length === 0 ? (
          <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-14 text-center">
            <ShoppingBag className="mx-auto h-12 w-12 text-gold-600 mb-3" />
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50">
              Your cart is empty
            </h2>
            <p className="mt-2 text-xs text-[#5a6b60] dark:text-cream-200/70">
              Browse our 197 authentic dishes and add your favourites.
            </p>
            <Link
              href="/menu"
              className="mt-6 inline-block rounded-full bg-forest-900 dark:bg-gold-500 px-7 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
            >
              Browse Complete Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-3">
              {cartList.map((entry) => (
                <div
                  key={entry.item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-cream-300 dark:border-gold-500/20 bg-white dark:bg-charcoal-900 p-4 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${entry.item.id}`}
                      className="font-bold text-sm sm:text-base text-forest-900 dark:text-cream-50 hover:text-gold-600"
                    >
                      {lang === "en" ? entry.item.en : entry.item.mr}
                    </Link>
                    <div className="text-xs text-[#64756b] dark:text-gold-300/75 font-marathi">
                      {lang === "en" ? entry.item.mr : entry.item.en}
                    </div>
                    <div className="mt-1 text-xs font-bold text-gold-600 dark:text-gold-400">
                      {entry.item.price !== null
                        ? `₹${entry.item.price} each`
                        : "ON MRP"}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center gap-1 rounded-full bg-cream-200 dark:bg-charcoal-800 p-1">
                      <button
                        type="button"
                        onClick={() => decrementItem(entry.item.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-charcoal-900 text-forest-900 dark:text-gold-300 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-bold text-forest-900 dark:text-cream-100">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          addItem(entry.item, entry.categoryEn, entry.categoryMr)
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-900 dark:bg-gold-500 text-gold-300 dark:text-forest-950 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(entry.item.id)}
                      className="p-2 text-[#8a9990] hover:text-red-500 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl border border-gold-500/35 bg-white dark:bg-charcoal-900 p-6 shadow-lg space-y-4">
                <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-cream-50">
                  Promo &amp; Offers
                </h2>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gold-600" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter offer code"
                      className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 pl-9 pr-3 py-2 text-xs font-mono uppercase text-forest-900 dark:text-cream-50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-bold text-gold-300 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponErr && <p className="text-xs text-red-600">{couponErr}</p>}
                {activeOffers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeOffers.map((off) => (
                      <button
                        key={off.code}
                        type="button"
                        onClick={() => handleApplyCoupon(off.code)}
                        className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2.5 py-1 text-[11px] font-bold text-gold-600 dark:text-gold-300 cursor-pointer"
                      >
                        {off.code}
                      </button>
                    ))}
                  </div>
                )}

                <div className="border-t border-cream-200 dark:border-gold-500/20 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5a6b60] dark:text-cream-200/75">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>-₹{appliedCoupon.discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-cream-200 dark:border-gold-500/20 text-lg font-bold text-forest-900 dark:text-gold-300">
                    <span>Total Payable</span>
                    <span>
                      ₹{finalTotal}
                      {hasMrpItems ? " + MRP" : ""}
                    </span>
                  </div>
                </div>

                <Link
                  href={
                    appliedCoupon
                      ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                      : "/checkout"
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 py-3.5 text-sm font-bold text-forest-950 shadow-md hover:brightness-110 transition-all"
                >
                  <span>Proceed to Secure Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <ContactSection />
    </div>
  );
}
