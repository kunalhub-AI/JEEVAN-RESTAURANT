import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "JEEVAN RESTAURANT | जीवन रेस्टॉरंट — Digital QR Menu & Online Ordering",
  manifest: "/manifest.webmanifest",
  description:
    "Official bilingual digital QR menu and WhatsApp ordering experience for Jeevan Restaurant. Authentic Punjabi, Maharashtrian, Thali, Snacks, Indo-Chinese & more. Call 093594 81210.",
  keywords: [
    "Jeevan Restaurant",
    "जीवन रेस्टॉरंट",
    "QR Digital Menu",
    "Maharashtrian Thali",
    "Punjabi Dishes",
    "Vegetarian Restaurant",
    "WhatsApp Food Order",
  ],
  openGraph: {
    title: "JEEVAN RESTAURANT | जीवन रेस्टॉरंट",
    description:
      "Explore the official bilingual Marathi & English digital menu of Jeevan Restaurant and order directly via WhatsApp.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A2419",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-cream-100 text-[#16231b] antialiased selection:bg-gold-500/30 selection:text-forest-900">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
