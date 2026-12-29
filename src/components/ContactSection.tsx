"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Share2,
  ArrowUp,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { JeevanLogo } from "./JeevanLogo";

export function ContactSection() {
  const { lang, restaurant } = useApp();

  const whatsappDirectUrl = `https://wa.me/${restaurant.whatsappInternational}?text=${encodeURIComponent(
    lang === "mr"
      ? "नमस्कार जीवन रेस्टॉरंट!"
      : "Hello Jeevan Restaurant!"
  )}`;

  return (
    <footer id="contact" className="relative bg-forest-950 text-cream-50 pt-20 pb-28 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-400">
            {lang === "en" ? "Connect With Us" : "आमच्याशी संपर्क साधा"}
          </p>
          <h2
            className={`mt-2 text-3xl sm:text-5xl font-bold text-cream-50 ${
              lang === "mr" ? "font-marathi-display" : "font-serif"
            }`}
          >
            {lang === "en" ? "Jeevan Restaurant" : "जीवन रेस्टॉरंट"}
          </h2>
          <p
            className={`mt-3 text-sm text-cream-200/75 ${
              lang === "mr" ? "font-marathi" : ""
            }`}
          >
            {lang === "en"
              ? "Call us directly or place your order on WhatsApp."
              : "थेट कॉल करा किंवा व्हॉट्सअ‍ॅपवर तुमची ऑर्डर पाठवा."}
          </p>
        </motion.div>

        {/* Contact Cards Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Phone & WhatsApp Card */}
          <div className="rounded-3xl border border-gold-500/30 bg-forest-900/70 p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-500/35 text-gold-300">
                <Phone className="h-5 w-5" />
              </div>
              <h3
                className={`mt-4 text-lg font-bold text-gold-300 ${
                  lang === "mr" ? "font-marathi" : "font-serif"
                }`}
              >
                {lang === "en" ? "Call & WhatsApp" : "कॉल व व्हॉट्सअ‍ॅप"}
              </h3>
              <p className="mt-1 text-xl font-bold tracking-wide text-cream-50">
                {restaurant.phoneDisplay}
              </p>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={`tel:${restaurant.phoneTel}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-4 py-2.5 text-xs font-bold text-forest-950 hover:brightness-110 transition-all"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
                  {lang === "en" ? "Click to Call" : "कॉल करा"}
                </span>
              </a>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-all"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className={lang === "mr" ? "font-marathi text-sm" : ""}>
                  {lang === "en" ? "WhatsApp Us" : "व्हॉट्सअ‍ॅप करा"}
                </span>
              </a>
            </div>
          </div>

          {/* Google Maps Location Placeholder */}
          <div className="rounded-3xl border border-gold-500/25 bg-forest-900/55 p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-500/35 text-gold-300">
                <MapPin className="h-5 w-5" />
              </div>
              <h3
                className={`mt-4 text-lg font-bold text-gold-300 ${
                  lang === "mr" ? "font-marathi" : "font-serif"
                }`}
              >
                {lang === "en" ? "Location & Maps" : "पत्ता आणि लोकेशन"}
              </h3>
              <p
                className={`mt-2 text-xs leading-relaxed text-cream-200/70 ${
                  lang === "mr" ? "font-marathi text-sm" : ""
                }`}
              >
                {restaurant.address
                  ? restaurant.address
                  : lang === "en"
                  ? "Google Maps location & exact street address placeholder — update with your verified Google Maps embed link."
                  : "गुगल मॅप्स लोकेशन आणि अचूक पत्ता येथे अपडेट केला जाईल."}
              </p>
            </div>
            {restaurant.googleMapsUrl ? (
              <a
                href={restaurant.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-2xl border border-gold-500/45 bg-forest-950/75 p-3.5 text-xs font-semibold text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-colors"
              >
                {lang === "en" ? "Open in Google Maps" : "गुगल मॅपवर पहा"}
              </a>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-gold-500/35 bg-forest-950/60 p-4 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-gold-300/80">
                  {lang === "en" ? "Google Maps Placeholder" : "गुगल मॅप प्लेसहोल्डर"}
                </span>
              </div>
            )}
          </div>

          {/* Opening Hours Placeholder */}
          <div className="rounded-3xl border border-gold-500/25 bg-forest-900/55 p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-500/35 text-gold-300">
                <Clock className="h-5 w-5" />
              </div>
              <h3
                className={`mt-4 text-lg font-bold text-gold-300 ${
                  lang === "mr" ? "font-marathi" : "font-serif"
                }`}
              >
                {lang === "en" ? "Opening Hours" : "उघडण्याची वेळ"}
              </h3>
              <p
                className={`mt-2 text-xs leading-relaxed text-cream-200/70 ${
                  lang === "mr" ? "font-marathi text-sm" : ""
                }`}
              >
                {restaurant.openingHours
                  ? restaurant.openingHours
                  : lang === "en"
                  ? "Restaurant opening hours placeholder — add official daily timings here."
                  : "रेस्टॉरंटची अधिकृत वेळ येथे जोडली जाईल."}
              </p>
            </div>
            {!restaurant.openingHours && (
              <div className="mt-5 rounded-2xl border border-dashed border-gold-500/35 bg-forest-950/60 p-4 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-gold-300/80">
                  {lang === "en" ? "Timings To Be Added" : "वेळ अपडेट करणे बाकी"}
                </span>
              </div>
            )}
          </div>

          {/* Social Media Links Placeholder */}
          <div className="rounded-3xl border border-gold-500/25 bg-forest-900/55 p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-500/15 border border-gold-500/35 text-gold-300">
                <Share2 className="h-5 w-5" />
              </div>
              <h3
                className={`mt-4 text-lg font-bold text-gold-300 ${
                  lang === "mr" ? "font-marathi" : "font-serif"
                }`}
              >
                {lang === "en" ? "Social Media" : "सोशल मीडिया"}
              </h3>
              <p
                className={`mt-2 text-xs leading-relaxed text-cream-200/70 ${
                  lang === "mr" ? "font-marathi text-sm" : ""
                }`}
              >
                {lang === "en"
                  ? "Connect your official Instagram, Facebook, and Google Business links here."
                  : "इन्स्टाग्राम, फेसबुक आणि गुगल बिझनेस लिंक येथे जोडा."}
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {["Instagram", "Facebook", "Google"].map((platform) => (
                <span
                  key={platform}
                  className="rounded-full border border-gold-500/30 bg-forest-950/70 px-3 py-1.5 text-[11px] font-medium text-cream-200/75"
                >
                  {platform}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="mt-14 pt-8 border-t border-gold-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <JeevanLogo light />
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-cream-200/70">
            <Link href="/about" className="hover:text-gold-300">About</Link>
            <Link href="/menu" className="hover:text-gold-300">Menu</Link>
            <Link href="/reservations" className="hover:text-gold-300">Reservations</Link>
            <Link href="/track" className="hover:text-gold-300">Track Order</Link>
            <Link href="/privacy-policy" className="hover:text-gold-300">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-gold-300">Terms &amp; Conditions</Link>
          </div>
          <p className="text-xs text-cream-200/65 text-center">
            © {new Date().getFullYear()} {restaurant.nameEn}.
          </p>
          <a
            href="#home"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 bg-forest-900 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500 hover:text-forest-950 transition-all"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{lang === "en" ? "Top" : "वर जा"}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
