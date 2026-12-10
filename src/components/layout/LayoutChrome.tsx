"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { PublicServiceDTO } from "@/lib/dto";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { ScrollReveal } from "@/components/layout/ScrollReveal";

export function LayoutChrome({
  children,
  services,
  settings,
}: {
  children: ReactNode;
  services: PublicServiceDTO[];
  settings: Record<string, string>;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return <main>{children}</main>;
  }

  return (
    <>
      <Header
        services={services}
        phone={settings.contact_phone}
        phoneRaw={settings.contact_phone_raw}
        email={settings.contact_email}
      />
      <main id="main-content">{children}</main>
      <Footer
        phone={settings.contact_phone}
        phoneRaw={settings.contact_phone_raw}
        email={settings.contact_email}
        address={settings.contact_address}
        whatsappUrl={settings.whatsapp_url}
      />
      <FloatingActions
        phoneRaw={settings.contact_phone_raw}
        whatsappUrl={settings.whatsapp_url}
      />
      <ScrollReveal />
    </>
  );
}
