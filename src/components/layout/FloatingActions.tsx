export function FloatingActions({
  phoneRaw = "+917984221915",
  whatsappUrl = "https://wa.me/917984221915",
}: {
  phoneRaw?: string;
  whatsappUrl?: string;
}) {
  const safeWhatsapp = whatsappUrl.replace(/^http:\/\//i, "https://");
  return (
    <div className="floating-actions" aria-label="Quick contact actions">
      <a
        href={safeWhatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="fab-btn fab-whatsapp"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        💬
      </a>
      <a
        href={`tel:${phoneRaw}`}
        className="fab-btn fab-call"
        aria-label="Call Nilkanth Architects"
        title="Call Studio"
      >
        📞
      </a>
    </div>
  );
}
