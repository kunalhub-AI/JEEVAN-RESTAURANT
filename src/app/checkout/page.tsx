"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, CreditCard, Lock, MessageCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    customer,
    customerCsrf,
    validatedTable,
    cartList,
    subtotal,
    hasMrpItems,
    clearCart,
    restaurant,
  } = useApp();

  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">(
    "DINE_IN"
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PAY_AT_COUNTER" | "UPI_QR" | "RAZORPAY"
  >("PAY_AT_COUNTER");
  const [gatewayConfigured, setGatewayConfigured] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const idempotencyKey = useMemo(
    () => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    const qCoupon = new URLSearchParams(window.location.search).get("coupon");
    if (qCoupon) setCouponCode(qCoupon.toUpperCase());

    fetch("/api/v1/payments")
      .then((r) => r.json())
      .then((d) => setGatewayConfigured(Boolean(d?.gatewayConfigured)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (customer) {
      setCustomerName((prev) => prev || customer.name);
      setCustomerPhone((prev) => prev || customer.phone);
      setDeliveryAddress((prev) => prev || customer.address);
    }
    if (validatedTable) {
      setTableNumber(validatedTable.tableNumber);
      setOrderType("DINE_IN");
    }
  }, [customer, validatedTable]);

  const canCheckoutWithoutLogin = Boolean(validatedTable);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartList.length === 0) return;
    setSubmitting(true);
    setError("");

    try {
      const source = validatedTable ? "QR_TABLE" : "ONLINE";
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customerCsrf ? { "X-CSRF-Token": customerCsrf } : {}),
        },
        body: JSON.stringify({
          source,
          qrToken: validatedTable?.qrToken || undefined,
          orderType,
          customerName,
          customerPhone,
          tableNumber,
          deliveryAddress,
          notes,
          couponCode: couponCode || undefined,
          paymentMethod,
          idempotencyKey,
          items: cartList.map((entry) => ({
            productId: entry.item.id,
            quantity: entry.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not place order.");
      } else {
        clearCart();
        router.push(
          `/track?order=${encodeURIComponent(data.order.orderNumber)}`
        );
      }
    } catch {
      setError("Network error while placing order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 mb-6">
          Secure Checkout
        </h1>

        {cartList.length === 0 ? (
          <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-12 text-center">
            <p className="text-sm text-[#5a6b60] dark:text-cream-200/75">
              Your cart is empty. Add dishes from the menu before checking out.
            </p>
            <Link
              href="/menu"
              className="mt-5 inline-block rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
            >
              Go to Menu
            </Link>
          </div>
        ) : !customer && !canCheckoutWithoutLogin ? (
          <div className="rounded-3xl border border-gold-500/35 bg-white dark:bg-charcoal-900 p-8 sm:p-10 text-center max-w-lg mx-auto shadow-lg">
            <Lock className="mx-auto h-10 w-10 text-gold-600 mb-3" />
            <h2 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-50">
              Customer Sign-In Required for Online Checkout
            </h2>
            <p className="mt-2 text-xs text-[#5a6b60] dark:text-cream-200/75 leading-relaxed">
              Sign in or create a customer account to place a tracked online order, save your order history, and receive real-time kitchen updates.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?next=/checkout"
                className="rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
              >
                Sign In to Checkout
              </Link>
              <Link
                href="/register"
                className="rounded-full border border-forest-900/30 dark:border-gold-500/40 px-6 py-3 text-xs font-bold text-forest-900 dark:text-gold-300"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            <div className="lg:col-span-7 rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-6 sm:p-7 space-y-5 shadow-md">
              <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-cream-50">
                Dining &amp; Contact Information
              </h2>

              {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {(["DINE_IN", "TAKEAWAY", "DELIVERY"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOrderType(t)}
                    className={`rounded-xl py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                      orderType === t
                        ? "bg-forest-900 text-gold-300 border-gold-500"
                        : "bg-cream-50 dark:bg-charcoal-800 text-forest-900 dark:text-cream-200 border-cream-300 dark:border-gold-500/20"
                    }`}
                  >
                    {t.replace("_", " ")}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                  />
                </div>
              </div>

              {orderType === "DINE_IN" && (
                <div>
                  <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                    Table Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="e.g. Table 4"
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                  />
                </div>
              )}

              {orderType === "DELIVERY" && (
                <div>
                  <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                    Delivery Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Kitchen Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Less spicy, no onion/garlic, extra butter..."
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>

              {/* Payment Method */}
              <div className="pt-3 border-t border-cream-200 dark:border-gold-500/20 space-y-2.5">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-900 dark:text-gold-300">
                  <CreditCard className="h-4 w-4" />
                  Payment Method
                </h3>
                <label className="flex items-center justify-between rounded-xl border border-cream-300 dark:border-gold-500/25 p-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      checked={paymentMethod === "PAY_AT_COUNTER"}
                      onChange={() => setPaymentMethod("PAY_AT_COUNTER")}
                    />
                    <span className="text-xs font-semibold text-forest-900 dark:text-cream-100">
                      Pay at Restaurant Counter (Cash / Card / UPI)
                    </span>
                  </div>
                </label>
                <label className="flex items-center justify-between rounded-xl border border-cream-300 dark:border-gold-500/25 p-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      checked={paymentMethod === "UPI_QR"}
                      onChange={() => setPaymentMethod("UPI_QR")}
                    />
                    <span className="text-xs font-semibold text-forest-900 dark:text-cream-100">
                      UPI Scan at Table / Counter (Verified by Staff)
                    </span>
                  </div>
                </label>
                <label
                  className={`flex items-center justify-between rounded-xl border border-cream-300 dark:border-gold-500/25 p-3 ${
                    gatewayConfigured ? "cursor-pointer" : "opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      disabled={!gatewayConfigured}
                      checked={paymentMethod === "RAZORPAY"}
                      onChange={() => setPaymentMethod("RAZORPAY")}
                    />
                    <span className="text-xs font-semibold text-forest-900 dark:text-cream-100">
                      Online Payment Gateway (Razorpay)
                    </span>
                  </div>
                  {!gatewayConfigured && (
                    <span className="text-[10px] font-semibold text-gold-600">
                      Set RAZORPAY_KEY_ID
                    </span>
                  )}
                </label>
              </div>
            </div>

            {/* Order Summary Column */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-gold-500/35 bg-forest-950 text-cream-50 p-6 space-y-4 shadow-xl">
                <h2 className="font-serif text-xl font-bold text-gold-300">
                  Order Summary
                </h2>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs divide-y divide-gold-500/15">
                  {cartList.map((entry) => (
                    <div
                      key={entry.item.id}
                      className="pt-2 first:pt-0 flex justify-between gap-2"
                    >
                      <span>
                        {entry.item.en} × {entry.quantity}
                      </span>
                      <span className="font-semibold text-gold-300">
                        {entry.item.price !== null
                          ? `₹${entry.item.price * entry.quantity}`
                          : "ON MRP"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gold-500/25 pt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-xs text-cream-200/80">
                    <span>Server-Verified Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  {couponCode && (
                    <div className="flex justify-between text-xs text-emerald-300">
                      <span>Coupon Applied</span>
                      <span>{couponCode}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold text-gold-300 pt-2">
                    <span>Estimated Total</span>
                    <span>
                      ₹{subtotal}
                      {hasMrpItems ? " + MRP" : ""}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-gradient-to-r from-gold-500 to-gold-400 py-3.5 text-sm font-bold text-forest-950 shadow-lg hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? "Placing Verified Order..."
                    : "Confirm & Place Order"}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-cream-200/70">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                  <span>Prices &amp; totals are calculated server-side</span>
                </div>

                <a
                  href={`https://wa.me/${restaurant.whatsappInternational}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-200"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Need help? WhatsApp {restaurant.phoneDisplay}
                </a>
              </div>
            </div>
          </form>
        )}
      </main>
      <ContactSection />
    </div>
  );
}
