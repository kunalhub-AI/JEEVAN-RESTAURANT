"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Package, Calendar, LogOut, Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { useApp } from "@/context/AppContext";

export default function CustomerAccountPage() {
  const router = useRouter();
  const { customer, customerCsrf, refreshCustomer, logoutCustomer } = useApp();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (customer) {
      setName(customer.name || "");
      setPhone(customer.phone || "");
      setAddress(customer.address || "");
    }
  }, [customer]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/v1/customer/auth", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": customerCsrf,
        },
        body: JSON.stringify({
          name,
          phone,
          address,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to update profile.");
      } else {
        setMessage("Profile saved successfully.");
        setCurrentPassword("");
        setNewPassword("");
        await refreshCustomer();
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!customer) {
    return (
      <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
        <Navbar />
        <main className="pt-32 pb-24 px-4 text-center max-w-md mx-auto">
          <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-50">
            Sign in to view your account
          </h1>
          <p className="mt-2 text-sm text-[#5a6b60] dark:text-cream-200/70">
            Manage your profile, saved details, order history, and reservations.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-full bg-forest-900 dark:bg-gold-500 px-6 py-3 text-xs font-bold text-gold-300 dark:text-forest-950"
            >
              Customer Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-forest-900/30 dark:border-gold-500/40 px-6 py-3 text-xs font-bold text-forest-900 dark:text-gold-300"
            >
              Create Account
            </Link>
          </div>
        </main>
        <ContactSection />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-5xl pt-28 pb-20 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
              Customer Account
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
              Welcome, {customer.name}
            </h1>
            <p className="text-xs text-[#5a6b60] dark:text-cream-200/70">
              {customer.email}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 rounded-full bg-forest-900 px-4 py-2.5 text-xs font-bold text-gold-300"
            >
              <Package className="h-3.5 w-3.5" />
              My Orders
            </Link>
            <Link
              href="/reservations"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-white dark:bg-charcoal-900 px-4 py-2.5 text-xs font-semibold text-forest-900 dark:text-gold-300"
            >
              <Calendar className="h-3.5 w-3.5" />
              Reservations
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logoutCustomer();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-6 sm:p-8 shadow-lg space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-cream-200 dark:border-gold-500/20 pb-3">
            <User className="h-4 w-4 text-gold-600" />
            <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-cream-50">
              Profile &amp; Saved Details
            </h2>
          </div>

          {message && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
              <Check className="h-4 w-4" />
              <span>{message}</span>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
              Saved Delivery Address (Optional)
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Flat, Street, Landmark..."
              className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
            />
          </div>

          <div className="pt-3 border-t border-cream-200 dark:border-gold-500/20 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                Current Password (only if changing password)
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest-900 dark:text-cream-200 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-cream-300 dark:border-gold-500/30 bg-cream-50 dark:bg-charcoal-800 px-3.5 py-2.5 text-sm text-forest-900 dark:text-cream-50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-7 py-3 text-xs font-bold text-forest-950 shadow-md hover:brightness-110 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>
      </main>
      <ContactSection />
    </div>
  );
}
