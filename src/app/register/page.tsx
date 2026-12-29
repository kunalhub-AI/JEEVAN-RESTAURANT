"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Eye, EyeOff, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { lang, refreshCustomer } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          name,
          email,
          phone,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Registration failed.");
      } else {
        await refreshCustomer();
        router.push("/account");
      }
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-gold-500/35 bg-white dark:bg-charcoal-900 p-7 sm:p-8 shadow-xl">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-900 text-gold-300">
              <UserPlus className="h-5 w-5" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-50">
              {lang === "en" ? "Create Customer Account" : "नवीन ग्राहक खाते"}
            </h1>
            <p className="mt-1 text-xs text-[#5a6b60] dark:text-cream-200/70">
              {lang === "en"
                ? "Order faster, track kitchen status & manage reservations"
                : "ऑनलाइन ऑर्डर, लाइव्ह ट्रॅकिंग आणि टेबल बुकिंगसाठी नोंदणी करा"}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Password * (8+ chars, letters &amp; numbers)
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 pr-10 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64756b] cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-forest-900 to-forest-800 dark:from-gold-500 dark:to-gold-400 py-3 text-sm font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? "Creating account..." : "Create Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-cream-200 dark:border-gold-500/20 text-center text-xs text-[#5a6b60] dark:text-cream-200/70">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-forest-900 dark:text-gold-300 hover:underline"
            >
              Sign In
            </Link>
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
