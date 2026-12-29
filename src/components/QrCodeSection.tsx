"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";
import {
  QrCode,
  Download,
  Printer,
  Copy,
  Check,
  Smartphone,
  X,
  Link2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import menuData from "@/data/menu.json";

function QrCardContent({
  menuUrl,
  setMenuUrl,
  defaultUrl,
  inModal = false,
}: {
  menuUrl: string;
  setMenuUrl: (url: string) => void;
  defaultUrl: string;
  inModal?: boolean;
}) {
  const { lang } = useApp();
  const [copied, setCopied] = useState(false);
  const qrCanvasWrapperRef = useRef<HTMLDivElement>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadPrintablePng = () => {
    const sourceCanvas = qrCanvasWrapperRef.current?.querySelector("canvas");
    if (!sourceCanvas) return;

    // Create high-res printable table tent card (900 x 1260)
    const width = 900;
    const height = 1260;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Deep forest green background
    ctx.fillStyle = "#0A2419";
    ctx.fillRect(0, 0, width, height);

    // Outer & inner gold border
    ctx.strokeStyle = "#C8A049";
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, width - 72, height - 72);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, width - 104, height - 104);

    // Header Title
    ctx.fillStyle = "#E2C172";
    ctx.font = "bold 46px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("JEEVAN RESTAURANT", width / 2, 145);

    ctx.fillStyle = "#F3EBDC";
    ctx.font = "600 34px sans-serif";
    ctx.fillText("जीवन रेस्टॉरंट", width / 2, 200);

    // Gold divider
    ctx.strokeStyle = "#C8A049";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(240, 232);
    ctx.lineTo(660, 232);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = "#F0D794";
    ctx.font = "600 24px sans-serif";
    ctx.fillText("SCAN FOR DIGITAL MENU & WHATSAPP ORDER", width / 2, 285);
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "500 24px sans-serif";
    ctx.fillText("डिजिटल मेनू आणि ऑर्डरसाठी स्कॅन करा", width / 2, 328);

    // White rounded frame behind QR
    const qrBoxSize = 520;
    const qrX = (width - qrBoxSize) / 2;
    const qrY = 380;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 28);
    ctx.fill();

    // Draw QR code centered
    const qrSize = 440;
    ctx.drawImage(
      sourceCanvas,
      (width - qrSize) / 2,
      qrY + (qrBoxSize - qrSize) / 2,
      qrSize,
      qrSize
    );

    // Footer info
    ctx.fillStyle = "#E2C172";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(`CALL / WHATSAPP: ${menuData.restaurant.phoneDisplay}`, width / 2, 995);

    ctx.fillStyle = "#D4C6A8";
    ctx.font = "20px sans-serif";
    ctx.fillText("ENGLISH  |  मराठी  •  NO APP REQUIRED", width / 2, 1045);

    ctx.fillStyle = "#A4B8AC";
    ctx.font = "18px monospace";
    const displayUrl = menuUrl.length > 52 ? `${menuUrl.slice(0, 49)}...` : menuUrl;
    ctx.fillText(displayUrl, width / 2, 1115);

    const link = document.createElement("a");
    link.download = "jeevan-restaurant-qr-menu.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div
      className={`grid grid-cols-1 ${
        inModal ? "md:grid-cols-2 gap-6" : "lg:grid-cols-12 gap-10"
      } items-center`}
    >
      {/* Printable QR Table Tent Card */}
      <div className={inModal ? "" : "lg:col-span-5 flex justify-center"}>
        <div
          id={inModal ? undefined : "printable-qr-card"}
          className="relative w-full max-w-[360px] mx-auto rounded-[28px] border-2 border-gold-500/70 bg-forest-950 p-6 sm:p-7 text-center text-cream-50 shadow-[0_24px_60px_rgba(6,24,16,0.35)]"
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-gold-500/30" />

          <p className="font-serif text-xl font-bold tracking-[0.14em] text-gold-300">
            JEEVAN RESTAURANT
          </p>
          <p className="font-marathi text-base font-medium text-cream-100 mt-0.5">
            जीवन रेस्टॉरंट
          </p>

          <div className="my-3 h-[1px] w-28 mx-auto bg-gradient-to-r from-transparent via-gold-400 to-transparent" />

          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-300 font-semibold">
            {lang === "en" ? "Scan for Digital Menu" : "डिजिटल मेनूसाठी स्कॅन करा"}
          </p>

          <div
            ref={qrCanvasWrapperRef}
            className="mt-4 inline-flex items-center justify-center rounded-2xl bg-white p-4 shadow-inner"
          >
            <QRCodeCanvas
              value={menuUrl}
              size={208}
              bgColor="#FFFFFF"
              fgColor="#0A2419"
              level="H"
              includeMargin={false}
            />
          </div>

          <p className="mt-4 text-xs font-semibold text-gold-300 tracking-wider">
            {menuData.restaurant.phoneDisplay}
          </p>
          <p className="mt-1 text-[11px] text-cream-200/70">
            ENGLISH | मराठी • Android &amp; iPhone
          </p>
        </div>
      </div>

      {/* Controls & Info */}
      <div className={inModal ? "space-y-4" : "lg:col-span-7 space-y-6"}>
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-forest-900 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            <QrCode className="h-3.5 w-3.5" />
            <span className={lang === "mr" ? "font-marathi tracking-normal text-xs" : ""}>
              {lang === "en" ? "Contactless Table QR System" : "डिजिटल टेबल क्यूआर मेनू"}
            </span>
          </div>

          <h2
            className={`mt-3 text-2xl sm:text-4xl font-bold text-forest-900 dark:text-cream-50 ${
              lang === "mr" ? "font-marathi-display" : "font-serif"
            }`}
          >
            {lang === "en"
              ? "Scan, Browse & Order Instantly"
              : "स्कॅन करा, मेनू पहा आणि त्वरित ऑर्डर करा"}
          </h2>

          <p
            className={`mt-2.5 text-sm leading-relaxed text-[#4f5f54] dark:text-cream-200/75 ${
              lang === "mr" ? "font-marathi" : ""
            }`}
          >
            {lang === "en"
              ? "Works seamlessly on every Android and iPhone camera — no app installation required. Place this printable QR card on every table so guests open Jeevan Restaurant's bilingual menu directly."
              : "कोणत्याही अँड्रॉइड किंवा आयफोन कॅमेऱ्याने थेट स्कॅन करा — कोणतेही अ‍ॅप डाउनलोड करण्याची गरज नाही. हे प्रिंट करण्यायोग्य क्यूआर कार्ड प्रत्येक टेबलवर ठेवा."}
          </p>
        </div>

        {/* Linked Published URL Input */}
        <div className="rounded-2xl border border-gold-500/30 bg-white p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={inModal ? "qr-url-modal" : "qr-url-section"}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold text-forest-900 ${
                lang === "mr" ? "font-marathi" : ""
              }`}
            >
              <Link2 className="h-3.5 w-3.5 text-gold-600" />
              {lang === "en" ? "Linked Menu URL" : "मेनू वेबसाइट लिंक"}
            </label>
            {menuUrl !== defaultUrl && (
              <button
                type="button"
                onClick={() => setMenuUrl(defaultUrl)}
                className="text-[11px] font-semibold text-gold-600 hover:underline cursor-pointer"
              >
                {lang === "en" ? "Reset to live URL" : "सध्याची लिंक वापरा"}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <input
              id={inModal ? "qr-url-modal" : "qr-url-section"}
              type="url"
              value={menuUrl}
              onChange={(e) => setMenuUrl(e.target.value)}
              className="flex-1 min-w-0 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs font-mono text-forest-900 focus:border-gold-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest-900/20 bg-cream-100 px-3.5 py-2 text-xs font-semibold text-forest-900 hover:bg-cream-200 cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{lang === "en" ? "Copied" : "कॉपी"}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{lang === "en" ? "Copy" : "कॉपी"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadPrintablePng}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-forest-900 to-forest-800 px-6 py-3 text-xs sm:text-sm font-bold text-gold-300 shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span className={lang === "mr" ? "font-marathi" : ""}>
              {lang === "en"
                ? "Download Printable QR Card"
                : "प्रिंट करण्यायोग्य क्यूआर डाउनलोड करा"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-forest-900/25 bg-white px-5 py-3 text-xs sm:text-sm font-semibold text-forest-900 hover:border-gold-500 active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="h-4 w-4 text-gold-600" />
            <span className={lang === "mr" ? "font-marathi" : ""}>
              {lang === "en" ? "Print QR" : "प्रिंट करा"}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#5d6e64]">
          <Smartphone className="h-4 w-4 text-gold-600 shrink-0" />
          <span className={lang === "mr" ? "font-marathi" : ""}>
            {lang === "en"
              ? "Automatically stays linked to your published website domain."
              : "तुमच्या प्रकाशित वेबसाइटच्या लिंकशी आपोआप जोडलेले राहते."}
          </span>
        </div>
      </div>
    </div>
  );
}

export function QrCodeSection() {
  const { isQrOpen, setIsQrOpen, lang } = useApp();
  const [defaultUrl, setDefaultUrl] = useState("https://jeevan-restaurant.vercel.app/#menu");
  const [menuUrl, setMenuUrl] = useState("https://jeevan-restaurant.vercel.app/#menu");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const liveUrl = `${window.location.origin}/#menu`;
      setDefaultUrl(liveUrl);
      setMenuUrl(liveUrl);
    }
  }, []);

  return (
    <>
      <section
        id="qr-menu"
        className="relative py-20 sm:py-24 bg-cream-200/75 dark:bg-charcoal-900 border-y border-gold-500/20 transition-colors"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <QrCardContent
            menuUrl={menuUrl}
            setMenuUrl={setMenuUrl}
            defaultUrl={defaultUrl}
          />
        </div>
      </section>

      {/* Quick QR Modal */}
      <AnimatePresence>
        {isQrOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsQrOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/75 backdrop-blur-sm p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-gold-500/40 bg-cream-100 p-6 sm:p-8 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsQrOpen(false)}
                className="absolute top-4 right-4 rounded-full p-2 text-forest-900 hover:bg-cream-200 cursor-pointer"
                aria-label={lang === "en" ? "Close QR modal" : "बंद करा"}
              >
                <X className="h-5 w-5" />
              </button>
              <QrCardContent
                menuUrl={menuUrl}
                setMenuUrl={setMenuUrl}
                defaultUrl={defaultUrl}
                inModal
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
