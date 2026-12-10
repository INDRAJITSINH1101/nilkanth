import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ToastProvider } from "@/components/ui/Primitives";
import { LayoutChrome } from "@/components/layout/LayoutChrome";
import { GoogleAnalytics } from "@/components/layout/GoogleAnalytics";
import { getSiteSettings, listServices } from "@/server/services/catalog.service";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.nilkantharchitect.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Nilkanth Architects & Construction And Consultancy | Est. 1972",
    template: "%s | Nilkanth Architects",
  },
  description:
    "Ahmedabad's premier architectural design, luxury interior architecture, turnkey civil construction, and AUDA/AMC consultancy firm since 1972.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Nilkanth Architects",
    title: "Nilkanth Architects & Construction And Consultancy",
    description:
      "Multidisciplinary architecture, luxury interiors, turnkey construction & PMC studio in Ahmedabad, Gujarat.",
    images: [{ url: "/images/gallery/654628309.jpg", width: 1200, height: 630 }],
  },
  alternates: {
    canonical: "/",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  let services: Awaited<ReturnType<typeof listServices>> = [];
  let settings: Record<string, string> = {};

  try {
    [services, settings] = await Promise.all([listServices(), getSiteSettings()]);
  } catch (err) {
    console.error("[RootLayoutDataFallback]", err);
  }

  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${plusJakarta.variable}`}>
      <body>
        <QueryProvider>
          <ToastProvider>
            <LayoutChrome services={services} settings={settings}>
              {children}
            </LayoutChrome>
          </ToastProvider>
        </QueryProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
