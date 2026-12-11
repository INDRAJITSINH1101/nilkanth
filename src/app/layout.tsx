import type { Metadata } from "next";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import type { ReactNode } from "react";
import "./globals.css";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ToastProvider } from "@/components/ui/Primitives";
import { LayoutChrome } from "@/components/layout/LayoutChrome";
import { GoogleAnalytics } from "@/components/layout/GoogleAnalytics";
import { getSiteSettings, listNavServices } from "@/server/services/catalog.service";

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
  let services: Awaited<ReturnType<typeof listNavServices>> = [];
  let layoutSettings: Record<string, string> = {};

  try {
    const [navSvcs, allSettings] = await Promise.all([listNavServices(), getSiteSettings()]);
    services = navSvcs;
    layoutSettings = {
      contact_phone: allSettings.contact_phone || "",
      contact_phone_raw: allSettings.contact_phone_raw || "",
      contact_email: allSettings.contact_email || "",
      contact_address: allSettings.contact_address || "",
      whatsapp_url: allSettings.whatsapp_url || "",
    };
  } catch (err) {
    console.error("[RootLayoutDataFallback]", err);
  }

  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <ToastProvider>
            <LayoutChrome services={services} settings={layoutSettings}>
              {children}
            </LayoutChrome>
          </ToastProvider>
        </QueryProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
