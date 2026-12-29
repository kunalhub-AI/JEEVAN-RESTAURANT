"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  AlertCircle,
  User,
  Hash,
  FileText,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const QUICK_TABLES = ["Table 1", "Table 2", "Table 3", "Table 4", "Table 5", "Takeaway"];

export function CartDrawer() {
  const {
    lang,
    restaurant,
    cartList,
    totalItems,
    subtotal,
    hasMrpItems,
    addItem,
    decrementItem,
    removeItem,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    recordOrder,
  } = useApp();

  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState("");
  const [whatsappOpened, setWhatsappOpened] = useState(false);

  const buildWhatsAppMessage = () => {
    const lines: string[] = [];
    lines.push(`*${restaurant.nameEn} (${restaurant.nameMr})*`);
    lines.push(lang === "mr" ? "नवीन ऑर्डर तपशील:" : "New Order Details:");
    lines.push("----------------------------");
    lines.push(
      `${lang === "mr" ? "ग्राहकाचे नाव" : "Customer Name"}: ${customerName.trim()}`
    );
    lines.push(
      `${lang === "mr" ? "टेबल क्रमांक" : "Table Number"}: ${tableNumber.trim()}`
    );
    lines.push("----------------------------");
    cartList.forEach((entry, idx) => {
      const priceText =
        entry.item.price !== null
          ? `₹${entry.item.price * entry.quantity} (₹${entry.item.price} x ${entry.quantity})`
          : `ON MRP x ${entry.quantity}`;
      lines.push(
        `${idx + 1}. ${entry.item.en} (${entry.item.mr}) x ${entry.quantity} — ${priceText}`
      );
    });
    lines.push("----------------------------");
    const totalLine = hasMrpItems
      ? `₹${subtotal} + ON MRP items`
      : `₹${subtotal}`;
    lines.push(`${lang === "mr" ? "एकूण रक्कम" : "Total Amount"}: *${totalLine}*`);
    if (notes.trim()) {
      lines.push(`${lang === "mr" ? "सूचना" : "Note"}: ${notes.trim()}`);
    }
    return lines.join("\n");
  };

  const handleWhatsAppOrder = () => {
    if (cartList.length === 0) return;
    if (!customerName.trim()) {
      setValidationError(
        lang === "en"
          ? "Please enter your name before opening WhatsApp."
          : "कृपया व्हॉट्सअ‍ॅप उघडण्यापूर्वी तुमचे नाव टाका."
      );
      return;
    }
    if (!tableNumber.trim()) {
      setValidationError(
        lang === "en"
          ? "Please select or enter your Table Number (or Takeaway)."
          : "कृपया टेबल क्रमांक निवडा किंवा लिहा (किंवा पार्सल)."
      );
      return;
    }

    setValidationError("");
    recordOrder({
      customerName: customerName.trim(),
      tableNumber: tableNumber.trim(),
      notes: notes.trim(),
      items: cartList.map((entry) => ({
        id: entry.item.id,
        en: entry.item.en,
        mr: entry.item.mr,
        quantity: entry.quantity,
        price: entry.item.price,
        priceDisplay: entry.item.priceDisplay,
      })),
      subtotal,
      hasMrpItems,
    });

    const message = buildWhatsAppMessage();
    const url = `https://wa.me/${restaurant.whatsappInternational}?text=${encodeURIComponent(
      message
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setWhatsappOpened(true);
  };

  return (
    <>
      {/* Floating Mobile-First Bottom Cart Bar */}
      <AnimatePresence>
        {totalItems > 0 && !isCartOpen && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-lg"
          >
            <button
              type="button"
              onClick={() => {
                setWhatsappOpened(false);
                setIsCartOpen(true);
              }}
              className="w-full flex items-center justify-between rounded-2xl border border-gold-400/55 bg-forest-950/95 backdrop-blur-xl px-5 py-3.5 text-cream-50 shadow-[0_16px_45px_rgba(6,24,16,0.45)] hover:bg-forest-900 active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-forest-950 font-bold">
                  {totalItems}
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-gold-300">
                    ₹{subtotal}
                    {hasMrpItems ? " + MRP" : ""}
                  </div>
                  <div
                    className={`text-[11px] text-cream-200/80 ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en"
                      ? `${totalItems} item${totalItems > 1 ? "s" : ""} selected`
                      : `${totalItems} पदार्थ निवडले आहेत`}
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-4 py-2 text-xs font-bold text-forest-950">
                <ShoppingBag className="h-3.5 w-3.5" />
                <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
                  {lang === "en" ? "View Order" : "ऑर्डर पहा"}
                </span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 z-50 flex justify-end bg-forest-950/75 backdrop-blur-sm"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-cream-50 dark:bg-charcoal-950 shadow-2xl border-l border-gold-500/30"
              aria-label="Order cart"
            >
              {/* Header */}
              <div className="flex items-center justify-between bg-forest-950 px-5 py-4 text-cream-50 border-b border-gold-500/25">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-300">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div>
                    <h2
                      className={`text-lg font-bold text-gold-300 ${
                        lang === "mr" ? "font-marathi" : "font-serif tracking-wide"
                      }`}
                    >
                      {lang === "en" ? "Your Order" : "तुमची ऑर्डर"}
                    </h2>
                    <p className="text-[11px] text-cream-200/75">
                      {restaurant.nameEn} • {totalItems}{" "}
                      {lang === "en" ? "items" : "पदार्थ"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="rounded-full p-2 text-cream-100 hover:bg-forest-800 cursor-pointer"
                  aria-label="Close order drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {cartList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-200 dark:bg-charcoal-800 text-forest-800 dark:text-gold-300 mb-4">
                      <ShoppingBag className="h-7 w-7" />
                    </div>
                    <h3
                      className={`text-lg font-bold text-forest-900 dark:text-cream-50 ${
                        lang === "mr" ? "font-marathi" : "font-serif"
                      }`}
                    >
                      {lang === "en"
                        ? "Your order tray is empty"
                        : "तुमची ऑर्डर यादी रिकामी आहे"}
                    </h3>
                    <p
                      className={`mt-1.5 text-xs text-[#5d6e64] dark:text-cream-200/70 max-w-xs ${
                        lang === "mr" ? "font-marathi text-sm" : ""
                      }`}
                    >
                      {lang === "en"
                        ? "Tap '+ Add' on any dish from the menu to start building your WhatsApp order."
                        : "ऑर्डर करण्यासाठी मेनूमधील कोणत्याही पदार्थावर '+ जोडा' वर क्लिक करा."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCartOpen(false)}
                      className="mt-6 rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-2.5 text-xs font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
                    >
                      {lang === "en" ? "Browse Menu" : "मेनू पहा"}
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Selected Dishes */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold uppercase tracking-wider text-forest-800 dark:text-gold-300 ${
                            lang === "mr"
                              ? "font-marathi tracking-normal text-sm"
                              : ""
                          }`}
                        >
                          {lang === "en" ? "Selected Dishes" : "निवडलेले पदार्थ"}
                        </span>
                        <button
                          type="button"
                          onClick={clearCart}
                          className="text-xs font-medium text-red-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          {lang === "en" ? "Clear all" : "सर्व काढा"}
                        </button>
                      </div>

                      {cartList.map((entry) => (
                        <div
                          key={entry.item.id}
                          className="rounded-2xl border border-cream-300 dark:border-gold-500/20 bg-white dark:bg-charcoal-900 p-3.5 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-sm font-bold text-forest-900 dark:text-cream-50 ${
                                  lang === "mr" ? "font-marathi" : ""
                                }`}
                              >
                                {lang === "en" ? entry.item.en : entry.item.mr}
                              </div>
                              <div
                                className={`text-[11px] text-[#66776d] dark:text-gold-300/75 ${
                                  lang === "en" ? "font-marathi" : ""
                                }`}
                              >
                                {lang === "en" ? entry.item.mr : entry.item.en}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(entry.item.id)}
                              className="p-1 text-[#8a9990] hover:text-red-500 cursor-pointer"
                              aria-label={`Remove ${entry.item.en}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="text-sm font-bold text-forest-900 dark:text-gold-300">
                              {entry.item.price !== null ? (
                                <>
                                  ₹{entry.item.price * entry.quantity}
                                  <span className="ml-1.5 text-[11px] font-normal text-[#74857b] dark:text-cream-200/60">
                                    (₹{entry.item.price} × {entry.quantity})
                                  </span>
                                </>
                              ) : (
                                <span className="text-xs font-bold text-gold-600 dark:text-gold-400">
                                  ON MRP × {entry.quantity}
                                </span>
                              )}
                            </div>

                            <div className="inline-flex items-center gap-1 rounded-full bg-cream-200 dark:bg-charcoal-800 p-0.5">
                              <button
                                type="button"
                                onClick={() => decrementItem(entry.item.id)}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-charcoal-900 text-forest-900 dark:text-gold-300 shadow-sm hover:bg-forest-900 hover:text-gold-300 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-6 text-center text-xs font-bold text-forest-900 dark:text-cream-100">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  addItem(
                                    entry.item,
                                    entry.categoryEn,
                                    entry.categoryMr
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-900 dark:bg-gold-500 text-gold-300 dark:text-forest-950 shadow-sm cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Customer Details Form */}
                    <div className="rounded-2xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-4 space-y-3">
                      <h3
                        className={`text-xs font-bold uppercase tracking-wider text-forest-900 dark:text-gold-300 ${
                          lang === "mr"
                            ? "font-marathi tracking-normal text-sm"
                            : ""
                        }`}
                      >
                        {lang === "en"
                          ? "Table & Customer Details"
                          : "ग्राहक व टेबल तपशील"}
                      </h3>

                      <div>
                        <label
                          htmlFor="customer-name"
                          className={`block text-xs font-medium text-[#4f5f54] dark:text-cream-200/80 mb-1 ${
                            lang === "mr" ? "font-marathi" : ""
                          }`}
                        >
                          {lang === "en" ? "Customer Name *" : "तुमचे नाव *"}
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-forest-700/60 dark:text-gold-400" />
                          <input
                            id="customer-name"
                            type="text"
                            value={customerName}
                            onChange={(e) => {
                              setCustomerName(e.target.value);
                              setValidationError("");
                            }}
                            placeholder={
                              lang === "en" ? "Enter your name" : "तुमचे नाव लिहा"
                            }
                            className="w-full rounded-xl border border-cream-300 dark:border-gold-500/25 bg-cream-50 dark:bg-charcoal-800 pl-9 pr-3 py-2.5 text-sm text-forest-900 dark:text-cream-100 focus:border-gold-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="table-number"
                          className={`block text-xs font-medium text-[#4f5f54] dark:text-cream-200/80 mb-1.5 ${
                            lang === "mr" ? "font-marathi" : ""
                          }`}
                        >
                          {lang === "en"
                            ? "Table Number (or Takeaway) *"
                            : "टेबल क्रमांक (किंवा पार्सल) *"}
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {QUICK_TABLES.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setTableNumber(t);
                                setValidationError("");
                              }}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                                tableNumber === t
                                  ? "bg-forest-900 dark:bg-gold-500 text-gold-300 dark:text-forest-950 border-gold-500"
                                  : "bg-cream-100 dark:bg-charcoal-800 text-forest-900 dark:text-cream-200 border-cream-300 dark:border-gold-500/20"
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <div className="relative">
                          <Hash className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-forest-700/60 dark:text-gold-400" />
                          <input
                            id="table-number"
                            type="text"
                            value={tableNumber}
                            onChange={(e) => {
                              setTableNumber(e.target.value);
                              setValidationError("");
                            }}
                            placeholder={
                              lang === "en"
                                ? "e.g. Table 4 or Takeaway"
                                : "उदा. टेबल 4 किंवा पार्सल"
                            }
                            className="w-full rounded-xl border border-cream-300 dark:border-gold-500/25 bg-cream-50 dark:bg-charcoal-800 pl-9 pr-3 py-2.5 text-sm text-forest-900 dark:text-cream-100 focus:border-gold-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="order-notes"
                          className={`block text-xs font-medium text-[#4f5f54] dark:text-cream-200/80 mb-1 ${
                            lang === "mr" ? "font-marathi" : ""
                          }`}
                        >
                          {lang === "en"
                            ? "Order Instructions (Optional)"
                            : "विशेष सूचना (ऐच्छिक)"}
                        </label>
                        <div className="relative">
                          <FileText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-forest-700/60 dark:text-gold-400" />
                          <textarea
                            id="order-notes"
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={
                              lang === "en"
                                ? "Less spicy, extra butter, etc."
                                : "कमी तिखट, एक्स्ट्रा बटर इ."
                            }
                            className="w-full rounded-xl border border-cream-300 dark:border-gold-500/25 bg-cream-50 dark:bg-charcoal-800 pl-9 pr-3 py-2 text-sm text-forest-900 dark:text-cream-100 focus:border-gold-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Subtotal & Summary */}
                    <div className="rounded-2xl bg-forest-900 p-4 text-cream-50 space-y-2 border border-gold-500/25">
                      <div className="flex justify-between text-xs text-cream-200/80">
                        <span className={lang === "mr" ? "font-marathi" : ""}>
                          {lang === "en" ? "Subtotal" : "उपएकूण"}
                        </span>
                        <span>₹{subtotal}</span>
                      </div>
                      {hasMrpItems && (
                        <div className="flex justify-between text-xs text-gold-300">
                          <span className={lang === "mr" ? "font-marathi" : ""}>
                            {lang === "en" ? "ON MRP Items" : "ON MRP पदार्थ"}
                          </span>
                          <span>
                            {lang === "en" ? "Billed at MRP" : "एमआरपी दराने"}
                          </span>
                        </div>
                      )}
                      <div className="border-t border-gold-500/25 pt-2 flex justify-between items-baseline">
                        <span
                          className={`text-sm font-bold text-gold-300 ${
                            lang === "mr" ? "font-marathi" : ""
                          }`}
                        >
                          {lang === "en" ? "Total Amount" : "एकूण रक्कम"}
                        </span>
                        <span className="text-xl font-bold text-cream-50">
                          ₹{subtotal}
                          {hasMrpItems ? (
                            <span className="text-xs font-semibold text-gold-300 ml-1">
                              + MRP
                            </span>
                          ) : null}
                        </span>
                      </div>
                    </div>

                    {validationError && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span className={lang === "mr" ? "font-marathi" : ""}>
                          {validationError}
                        </span>
                      </div>
                    )}

                    {whatsappOpened && (
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 leading-relaxed">
                        <p className={lang === "mr" ? "font-marathi" : ""}>
                          {lang === "en"
                            ? `WhatsApp has been opened with your order summary. Please tap Send in WhatsApp to confirm and submit your order to ${restaurant.nameEn} (${restaurant.phoneDisplay}).`
                            : "तुमच्या ऑर्डरचा तपशील व्हॉट्सअ‍ॅपमध्ये उघडला आहे. ऑर्डर पूर्ण करण्यासाठी कृपया व्हॉट्सअ‍ॅपमध्ये 'Send' बटण दाबा."}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Sticky Footer Action */}
              {cartList.length > 0 && (
                <div className="border-t border-cream-300 dark:border-gold-500/20 bg-white dark:bg-charcoal-900 p-4 space-y-2">
                  <a
                    href="/checkout"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-6 py-3 text-sm font-bold text-forest-950 shadow-md hover:brightness-110 transition-all"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>
                      {lang === "en"
                        ? "Proceed to Online Checkout"
                        : "ऑनलाइन चेकआउट करा"}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={handleWhatsAppOrder}
                    className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-emerald-700 to-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(4,120,87,0.35)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span className={lang === "mr" ? "font-marathi text-base" : ""}>
                      {lang === "en"
                        ? "Continue to WhatsApp Order"
                        : "व्हॉट्सअ‍ॅपवर ऑर्डर पाठवा"}
                    </span>
                  </button>
                  <p
                    className={`text-center text-[11px] text-[#64756b] dark:text-cream-200/60 ${
                      lang === "mr" ? "font-marathi" : ""
                    }`}
                  >
                    {lang === "en"
                      ? "Your order is submitted only after you send the message in WhatsApp."
                      : "व्हॉट्सअ‍ॅपवर मेसेज पाठवल्यानंतरच तुमची ऑर्डर नोंदवली जाईल."}
                  </p>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
