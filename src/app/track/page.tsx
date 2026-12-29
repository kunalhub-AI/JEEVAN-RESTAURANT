"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search, CheckCircle2, ChefHat, Clock, Utensils, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";

interface TrackedOrder {
  orderNumber: string;
  orderType: string;
  tableNumber: string;
  status: string;
  kitchenStatus: string;
  paymentStatus: string;
  totalAmount: number;
  hasMrpItems: boolean;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    en: string;
    mr: string;
    quantity: number;
    line_total: number;
    price: number | null;
  }>;
}

const STEPS = [
  { key: "PENDING", label: "Order Received", icon: Clock },
  { key: "ACCEPTED", label: "Accepted", icon: CheckCircle2 },
  { key: "PREPARING", label: "Preparing in Kitchen", icon: ChefHat },
  { key: "READY", label: "Ready to Serve", icon: Utensils },
  { key: "COMPLETED", label: "Completed", icon: CheckCircle2 },
];

export default function OrderTrackingPage() {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchOrder = useCallback(async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/v1/orders/${encodeURIComponent(code.trim())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data?.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Unable to reach tracking server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("order");
    if (initial) {
      setQuery(initial);
      fetchOrder(initial);
    }
  }, [fetchOrder]);

  // Auto-poll every 10s while tracking an active order
  useEffect(() => {
    if (!order || ["COMPLETED", "CANCELLED", "REJECTED"].includes(order.status)) {
      return;
    }
    const timer = setInterval(() => {
      fetchOrder(order.orderNumber);
    }, 10000);
    return () => clearInterval(timer);
  }, [order, fetchOrder]);

  const activeIdx = order
    ? Math.max(
        0,
        STEPS.findIndex((s) => s.key === order.status)
      )
    : -1;

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-3xl pt-28 pb-20 px-4 sm:px-6">
        <div className="text-center mb-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
            Live Kitchen Sync
          </span>
          <h1 className="mt-1 font-serif text-3xl sm:text-5xl font-bold text-forest-900 dark:text-cream-50">
            Live Order Tracking
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#5a6b60] dark:text-cream-200/70">
            Enter your order number (e.g. JVN-1001) to view real-time kitchen preparation status.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrder(query);
          }}
          className="flex gap-2 mb-8"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-600" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order Number (e.g. JVN-1001)"
              className="w-full rounded-full border border-gold-500/35 bg-white dark:bg-charcoal-900 pl-11 pr-4 py-3 text-sm font-mono uppercase text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
          >
            {loading ? "Checking..." : "Track"}
          </button>
        </form>

        {error && (
          <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-center text-xs text-red-800">
            {error}
          </div>
        )}

        {order && (
          <div className="rounded-3xl border border-gold-500/35 bg-white dark:bg-charcoal-900 p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 dark:border-gold-500/20 pb-4">
              <div>
                <div className="font-mono text-lg font-bold text-gold-600 dark:text-gold-400">
                  {order.orderNumber}
                </div>
                <div className="text-xs text-[#64756b] dark:text-cream-200/70">
                  {order.orderType}
                  {order.tableNumber ? ` • ${order.tableNumber}` : ""} • Kitchen:{" "}
                  <strong>{order.kitchenStatus}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fetchOrder(order.orderNumber)}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 px-3.5 py-1.5 text-xs font-semibold text-forest-900 dark:text-gold-300 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            {["CANCELLED", "REJECTED"].includes(order.status) ? (
              <div className="rounded-2xl bg-red-50 border border-red-300 p-4 text-sm font-bold text-red-800 text-center">
                Order Status: {order.status}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {STEPS.map((st, idx) => {
                  const Icon = st.icon;
                  const done = idx <= activeIdx;
                  return (
                    <div
                      key={st.key}
                      className={`rounded-2xl border p-3 text-center transition-all ${
                        done
                          ? "border-gold-500 bg-forest-900 text-gold-300"
                          : "border-cream-300 dark:border-gold-500/15 bg-cream-50 dark:bg-charcoal-800 text-[#7d8d83]"
                      }`}
                    >
                      <Icon className="mx-auto h-5 w-5 mb-1.5" />
                      <div className="text-[11px] font-bold">{st.label}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 border-t border-cream-200 dark:border-gold-500/20 pt-4 text-xs">
              {order.items.map((it, i) => (
                <div
                  key={`${it.en}-${i}`}
                  className="flex justify-between text-forest-900 dark:text-cream-100"
                >
                  <span>
                    {it.en} ({it.mr}) × {it.quantity}
                  </span>
                  <span className="font-semibold">
                    {it.price !== null ? `₹${it.line_total}` : "ON MRP"}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-cream-200 dark:border-gold-500/20 flex justify-between text-sm font-bold text-forest-900 dark:text-gold-300">
                <span>Payment: {order.paymentStatus}</span>
                <span>
                  Total: ₹{order.totalAmount}
                  {order.hasMrpItems ? " + MRP" : ""}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
      <ContactSection />
    </div>
  );
}
