import React from "react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-cream-100 dark:bg-charcoal-950">
      <Navbar />
      <main className="mx-auto max-w-4xl pt-28 pb-20 px-4 sm:px-6">
        <div className="rounded-3xl border border-gold-500/30 bg-white dark:bg-charcoal-900 p-8 shadow-md space-y-5 text-sm leading-relaxed text-[#425348] dark:text-cream-200/85">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50">
            Privacy Policy
          </h1>
          <p>
            Jeevan Restaurant respects your privacy. This policy outlines what information we collect when you browse our digital QR menu, register a customer account, place an order, or book a table reservation.
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            1. Information We Collect
          </h2>
          <p>
            We collect only the details necessary to fulfill your dining orders and reservations: your name, mobile number, email address, optional delivery address, table number, and order history.
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            2. Security &amp; Data Protection
          </h2>
          <p>
            Account passwords are stored strictly using salted cryptographic bcrypt hashes. Browser sessions use HttpOnly cookies, and we never store raw credit/debit card numbers or CVV codes on our servers.
          </p>
          <h2 className="font-serif text-xl font-bold text-forest-900 dark:text-gold-300">
            3. Contact
          </h2>
          <p>
            For questions regarding your account data, contact Jeevan Restaurant at 093594 81210.
          </p>
        </div>
      </main>
      <ContactSection />
    </div>
  );
}
