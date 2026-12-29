"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ArrowRight, Clock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

interface OrderSummaryRow {
  id: string;
  order_number: string;
  order_type: string;
  table_number: string;
  status: string;
  kitchen_status: string;
  payment_status: string;
  total_amount: number;
  has_mrp_items: number;
  created_at: string;
  items: Array<{
    id: string;
    en: string;
    mr: string;
    quantity: number;
    line_total: number;
    price: number | null;
  }>;
}

export default function CustomerOrdersPage() {
  const { customer } = useApp();
  const [orders, setOrders] = useState<OrderSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(Array.isArray(d.orders) ? d.orders : []))
      .finally(() => setLoading(false));
  }, [customer]);

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
              Order History
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
              My Orders
            </h1>
          </div>
          <Link
            href="/track"
            className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-white dark:bg-charcoal-900 px-5 py-2.5 text-xs font-semibold text-forest-900 dark:text-gold-300"
          >
            <Clock className="h-3.5 w-3.5" />
            Track by Order Number
          </Link>
        </div>

        {!customer ? (
          <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-gold-600 mb-3" />
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50">
              Sign in to view your past orders
            </h2>
            <p className="mt-2 text-xs text-[#5a6b60] dark:text-cream-200/70">
              Placed a table QR order without signing in? Use Track by Order Number above.
            </p>
            <Link
              href="/login?next=/orders"
              className="mt-5 inline-block rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
            >
              Sign In
            </Link>
          </div>
        ) : loading ? (
          <p className="text-sm text-[#5a6b60]">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-12 text-center">
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50">
              No orders yet
            </h2>
            <Link
              href="/menu"
              className="mt-5 inline-block rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-5 sm:p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 dark:border-gold-500/15 pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-gold-600 dark:text-gold-400">
                      {ord.order_number}
                    </span>
                    <div className="text-xs text-[#64756b] dark:text-cream-200/70">
                      {new Date(ord.created_at).toLocaleString()} • {ord.order_type}
                      {ord.table_number ? ` (${ord.table_number})` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-forest-900/10 dark:bg-gold-500/20 px-3 py-1 text-xs font-bold text-forest-900 dark:text-gold-300">
                      {ord.status}
                    </span>
                    <Link
                      href={`/track?order=${encodeURIComponent(ord.order_number)}`}
                      className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-3.5 py-1 text-xs font-bold text-forest-950"
                    >
                      Track <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-forest-900 dark:text-cream-100">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.en} ({it.mr}) × {it.quantity}
                      </span>
                      <span className="font-semibold">
                        {it.price !== null ? `₹${it.line_total}` : "ON MRP"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-2 border-t border-cream-200 dark:border-gold-500/15 flex justify-between text-sm font-bold text-forest-900 dark:text-gold-300">
                  <span>Payment: {ord.payment_status}</span>
                  <span>
                    Total: ₹{ord.total_amount}
                    {ord.has_mrp_items ? " + MRP" : ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <ContactSection />
    </div>
  );
}
