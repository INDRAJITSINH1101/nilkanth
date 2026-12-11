import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/shared/ContactForm";
import { getSiteSettings } from "@/server/services/catalog.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact Studio — Ridham Plaza, Ahmedabad",
  description:
    "Connect with Nilkanth Architects & Construction And Consultancy in Nikol, Ahmedabad for residential, commercial, and turnkey inquiries.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  let settings: Awaited<ReturnType<typeof getSiteSettings>> = {};
  try {
    settings = await getSiteSettings();
  } catch {
    // DB-less CI build fallback
  }
  const phone = settings.contact_phone || "+91 7984221915";
  const phoneRaw = settings.contact_phone_raw || "+917984221915";
  const email = settings.contact_email || "info@nilkantharchitect.in";
  const hours = settings.contact_hours || "Mon – Sat: 9:30 AM – 7:30 PM";
  const address =
    settings.contact_address ||
    "421, 4th Floor (Lift no 6), Ridham Plaza complex, near Amar Jawan Circle, Nikol, Ahmedabad, Gujarat 382350";
  const mapEmbed = settings.google_maps_embed || "";

  return (
    <>
      <section className="section-padding-sm bg-dark">
        <div className="container">
          <span className="section-tag">Corporate Studio</span>
          <h1 className="section-title" style={{ color: "#fff" }}>Connect With Nilkanth Architects</h1>
          <p className="section-subtitle">
            Schedule an in-person consultation at Ridham Plaza, Nikol, Ahmedabad or send your project brief online.
          </p>
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-info-cards">
              <div className="contact-info-card">
                <div className="contact-card-icon">📍</div>
                <div className="contact-card-content">
                  <h4>Ahmedabad Headquarters</h4>
                  <p>{address}</p>
                </div>
              </div>
              <div className="contact-info-card">
                <div className="contact-card-icon">📞</div>
                <div className="contact-card-content">
                  <h4>Direct Studio Line</h4>
                  <a href={`tel:${phoneRaw}`}>{phone}</a>
                </div>
              </div>
              <div className="contact-info-card">
                <div className="contact-card-icon">✉️</div>
                <div className="contact-card-content">
                  <h4>Official Email</h4>
                  <a href={`mailto:${email}`}>{email}</a>
                </div>
              </div>
              <div className="contact-info-card">
                <div className="contact-card-icon">🕒</div>
                <div className="contact-card-content">
                  <h4>Studio Hours</h4>
                  <p>{hours}</p>
                </div>
              </div>

              {mapEmbed ? (
                <div style={{ borderRadius: "14px", overflow: "hidden", border: "1px solid var(--border-light)", height: "260px" }}>
                  <iframe
                    src={mapEmbed}
                    title="Nilkanth Architects Studio Location"
                    width="100%"
                    height="260"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}
            </div>

            <Suspense fallback={<div className="ui-skeleton" style={{ height: 480 }} />}>
              <ContactForm />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
