import "server-only";
import nodemailer from "nodemailer";

export interface InquiryEmailPayload {
  id: number;
  full_name: string;
  phone: string;
  email?: string;
  service_interest: string;
  project_location?: string;
  message: string;
}

export async function sendInquiryEmail(inquiry: InquiryEmailPayload): Promise<void> {
  const host = process.env.SMTP_HOST?.trim();
  const to = process.env.NOTIFY_TO?.trim();
  if (!host || !to) return;

  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });

  const lines = [
    `New Inquiry #${inquiry.id}`,
    `Name: ${inquiry.full_name}`,
    `Phone: ${inquiry.phone}`,
    `Email: ${inquiry.email || "—"}`,
    `Service: ${inquiry.service_interest}`,
    `Location: ${inquiry.project_location || "—"}`,
    "",
    "Message:",
    inquiry.message,
  ];

  await transporter.sendMail({
    from: user || "noreply@nilkantharchitect.in",
    to,
    subject: `[Nilkanth Inquiry #${inquiry.id}] ${inquiry.service_interest} — ${inquiry.full_name}`,
    text: lines.join("\n"),
  });
}
