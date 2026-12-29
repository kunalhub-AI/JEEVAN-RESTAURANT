"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight, KeyRound } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function CustomerLoginPage() {
  const router = useRouter();
  const { lang, refreshCustomer } = useApp();
  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Login failed.");
      } else {
        await refreshCustomer();
        const nextUrl =
          new URLSearchParams(window.location.search).get("next") || "/account";
        router.push(nextUrl.startsWith("/") ? nextUrl : "/account");
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/v1/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "forgot_password", email, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Request failed.");
      } else {
        setInfo(data?.message || "Reset instructions processed.");
        if (data?.resetToken) {
          setResetToken(data.resetToken);
          setMode("reset");
        }
      }
    } catch {
      setError("Unable to process password reset request.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          email,
          resetToken,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Password reset failed.");
      } else {
        setInfo("Password updated! Sign in with your new password.");
        setMode("login");
        setPassword("");
      }
    } catch {
      setError("Unable to reset password.");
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
              {mode === "login" ? (
                <Lock className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-50">
              {mode === "login"
                ? lang === "en"
                  ? "Customer Sign In"
                  : "ग्राहक लॉगिन"
                : mode === "forgot"
                ? lang === "en"
                  ? "Forgot Password"
                  : "पासवर्ड विसरलात"
                : lang === "en"
                ? "Set New Password"
                : "नवीन पासवर्ड सेट करा"}
            </h1>
            <p className="mt-1 text-xs text-[#5a6b60] dark:text-cream-200/70">
              {lang === "en"
                ? "Access your Jeevan Restaurant orders, reservations & profile"
                : "तुमच्या ऑर्डर्स, टेबल बुकिंग आणि खात्यासाठी लॉगिन करा"}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              {info}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-600" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 pl-10 pr-3 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-600" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 pl-10 pr-10 py-2.5 text-sm text-forest-900 dark:text-cream-50 focus:border-gold-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64756b] cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-forest-900 dark:text-cream-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setInfo("");
                    setMode("forgot");
                  }}
                  className="font-semibold text-gold-600 dark:text-gold-400 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-forest-900 to-forest-800 dark:from-gold-500 dark:to-gold-400 py-3 text-sm font-bold text-gold-300 dark:text-forest-950 hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {mode === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Registered Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Registered Phone Number (for verification)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-forest-900 dark:bg-gold-500 py-3 text-sm font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
              >
                {loading ? "Verifying..." : "Request Password Reset"}
              </button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full text-xs font-semibold text-gold-600 dark:text-gold-400 hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {mode === "reset" && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  Reset Token
                </label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-xs font-mono text-forest-900 dark:text-cream-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                  New Password (min 8 chars, letter + number)
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-forest-900 dark:bg-gold-500 py-3 text-sm font-bold text-gold-300 dark:text-forest-950 cursor-pointer"
              >
                {loading ? "Updating..." : "Confirm New Password"}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-cream-200 dark:border-gold-500/20 text-center text-xs text-[#5a6b60] dark:text-cream-200/70">
            New to Jeevan Restaurant?{" "}
            <Link
              href="/register"
              className="font-bold text-forest-900 dark:text-gold-300 hover:underline"
            >
              Create Customer Account
            </Link>
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
