import React from "react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-4xl pt-28 pb-20 px-4 sm:px-6">
        <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-8 shadow-md space-y-5 text-sm leading-relaxed text-[#425348] dark:text-cream-200/85">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
            Terms &amp; Conditions
          </h1>
          <p>
            Welcome to the official digital menu and online ordering platform of Jeevan Restaurant. By using this website or QR table ordering service, you agree to the following terms:
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            1. Menu Pricing &amp; ON MRP Items
          </h2>
          <p>
            All dish prices match Jeevan Restaurant&apos;s official menu. Items marked &ldquo;ON MRP&rdquo; (such as packaged beverages and mineral water) are billed at their printed Maximum Retail Price at the restaurant.
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            2. Orders &amp; Reservations
          </h2>
          <p>
            All online and QR table orders are validated server-side against live menu availability. WhatsApp order drafts are submitted only after you send the message in WhatsApp.
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            3. Payments &amp; Refunds
          </h2>
          <p>
            Payments and any authorized refunds are verified by Jeevan Restaurant management. For assistance with an active order, call 093594 81210.
          </p>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
