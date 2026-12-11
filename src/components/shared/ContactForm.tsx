"use client";

import { useMutation } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { SelectDropdown } from "@/components/ui/Primitives";
import { contactSchema } from "@/lib/validation";

const SERVICE_OPTIONS = [
  "General Consultation",
  "Architecture Design",
  "Luxury Interior Design",
  "Turnkey Construction",
  "Civil & Industrial Structure",
  "AUDA / AMC Municipal Liaisoning",
  "Consultancy & PMC",
];

export function ContactForm() {
  const searchParams = useSearchParams();
  const initialService = searchParams.get("service") || "General Consultation";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceInterest, setServiceInterest] = useState(initialService);
  const [projectLocation, setProjectLocation] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: async (payload: Record<string, string>) => {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== "success") {
        throw new Error(json.error || json.message || "Submission failed");
      }
      return json as { message: string };
    },
    onSuccess: (data) => {
      setSuccessMsg(data.message);
      setClientError(null);
      setFullName("");
      setPhone("");
      setEmail("");
      setProjectLocation("");
      setMessage("");
    },
    onError: (err: Error) => {
      setClientError(err.message);
      setSuccessMsg(null);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setClientError(null);
    setSuccessMsg(null);

    const parsed = contactSchema.safeParse({
      full_name: fullName,
      phone,
      email,
      service_interest: serviceInterest,
      project_location: projectLocation,
      message,
    });
    if (!parsed.success) {
      setClientError(parsed.error.issues[0]?.message || "Please check all required fields.");
      return;
    }

    submitMutation.mutate({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      email: parsed.data.email || "",
      service_interest: parsed.data.service_interest,
      project_location: parsed.data.project_location || "",
      message: parsed.data.message,
      website,
    });
  }

  return (
    <form className="form-box" onSubmit={handleSubmit} noValidate>
      <h3 style={{ marginBottom: "0.4rem", color: "var(--color-blue)" }}>Request Project Consultation</h3>
      <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", marginBottom: "1.6rem" }}>
        Share your plot size, location, and vision. Our principal architects respond within 1 business day.
      </p>

      {successMsg ? <div className="form-message success">{successMsg}</div> : null}
      {clientError ? <div className="form-message error">{clientError}</div> : null}

      <div style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }} aria-hidden="true">
        <label htmlFor="c-website">Website</label>
        <input
          id="c-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="c-name">Full Name *</label>
        <input
          id="c-name"
          type="text"
          className="form-control"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Rajesh Patel"
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
        <div className="form-group">
          <label className="form-label" htmlFor="c-phone">Phone Number *</label>
          <input
            id="c-phone"
            type="tel"
            className="form-control"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="c-email">Email (Optional)</label>
          <input
            id="c-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
        <div className="form-group">
          <label className="form-label" htmlFor="c-service">Service Division *</label>
          <SelectDropdown
            id="c-service"
            value={serviceInterest}
            options={[
              ...(!SERVICE_OPTIONS.includes(serviceInterest)
                ? [{ value: serviceInterest, label: serviceInterest }]
                : []),
              ...SERVICE_OPTIONS.map((opt) => ({ value: opt, label: opt })),
            ]}
            onChange={(val) => setServiceInterest(val)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="c-location">Project Location</label>
          <input
            id="c-location"
            type="text"
            className="form-control"
            value={projectLocation}
            onChange={(e) => setProjectLocation(e.target.value)}
            placeholder="e.g. Nikol / SG Highway, Ahmedabad"
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="c-message">Project Brief *</label>
        <textarea
          id="c-message"
          className="form-control"
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe plot area, residential/commercial scope, and expected timeline..."
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", color: "#fff" }}
        disabled={submitMutation.isPending}
      >
        {submitMutation.isPending ? "Submitting Inquiry..." : "Submit Inquiry →"}
      </button>
    </form>
  );
}
