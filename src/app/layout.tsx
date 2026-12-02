import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";

import { FxRuntime } from "@/components/fx/FxRuntime";
import { Analytics } from "@/components/site/Analytics";
import { site } from "@/lib/salon/content";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Tukasa Salon · Unisex Salon in Chembur, Mumbai",
    template: "%s · Tukasa Salon, Chembur",
  },
  description:
    "Tukasa Salon is a unisex salon in Chembur, Mumbai for haircuts, hair spa, colour, beauty, bridal and party makeup, and nails. Book online with instant confirmation.",
  keywords: ["salon in Chembur", "unisex salon Chembur", "bridal makeup Chembur", "hair spa Chembur", "beauty salon Chembur", "Tukasa Salon"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: site.name,
    title: "Tukasa Salon · Unisex Salon in Chembur, Mumbai",
    description: "Hair, beauty, makeup and nails in the heart of Chembur. Book online, no advance payment.",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#191817",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${cormorant.variable} ${manrope.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <div className="grain-overlay" aria-hidden="true" />
        <FxRuntime />
        <Analytics />
      </body>
    </html>
  );
}
