import React, { useState } from "react";
import { PublicLayout } from "../layouts/PublicLayout";
import { useToast } from "../context/ToastContext";

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@scopeguardlite.com";

export function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "48px 0" }}>
        <div className="container" style={{ maxWidth: 800 }}>
          <div className="card" style={{ padding: 28 }}>
            <h1 style={{ marginTop: 0 }}>Privacy Policy</h1>
            <p style={{ color: "var(--color-text-secondary)" }}>
              ScopeGuard Lite respects the confidentiality of your business and your clients.
            </p>
            <h3>1. Private Project Documents</h3>
            <p>
              Your project scopes, client names, request text, and internal notes are strictly private to your
              authenticated account. Customer project documents are never used for public demonstrations,
              marketing examples, or cross-customer sharing.
            </p>
            <h3>2. Client Approval Links</h3>
            <p>
              When you share a proposal link, only the sanitized change-order details (freelancer name, proposal
              title, requested additions, deliverables, timeline, price, assumptions, and exclusions) are visible
              to the link recipient. Your original agreement and internal notes are never exposed.
            </p>
            <h3>3. Data Export &amp; Deletion</h3>
            <p>
              You can export your account data as JSON or permanently delete your account and all associated
              projects, analyses, and approval tokens from Account Settings at any time.
            </p>
            <h3>4. Security</h3>
            <p>
              Passwords are salted and hashed with bcrypt, authentication uses HTTP-only cookies with CSRF
              protection, and customer approval tokens are stored only as cryptographic hashes.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function TermsPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "48px 0" }}>
        <div className="container" style={{ maxWidth: 800 }}>
          <div className="card" style={{ padding: 28 }}>
            <h1 style={{ marginTop: 0 }}>Terms of Service</h1>
            <h3>1. Advisory Tool — Not Legal Advice</h3>
            <p>
              ScopeGuard Lite provides structured scope comparison and proposal drafting assistance. Outputs are
              advisory only and do not constitute legal advice or a binding legal determination.
            </p>
            <h3>2. Documented Proposal Approval</h3>
            <p>
              The customer approval workflow records a client&apos;s documented response (Approve, Decline, or Request
              Changes) with a timestamp and optional comment. It is not a legally certified electronic signature service.
            </p>
            <h3>3. User Responsibility</h3>
            <p>
              You remain responsible for reviewing all generated comparison items, timelines, deliverables, and
              pricing before sharing any change order with a customer.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function RefundPolicyPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "48px 0" }}>
        <div className="container" style={{ maxWidth: 800 }}>
          <div className="card" style={{ padding: 28 }}>
            <h1 style={{ marginTop: 0 }}>Refund Policy</h1>
            <p>
              The Free plan includes 2 scope analyses at no cost so you can evaluate ScopeGuard Lite before paying.
            </p>
            <p>
              For the $49 Founding Pilot one-time package, if you are not satisfied within 14 days of purchase and
              before completing your founder-assisted project review, contact{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: "var(--color-primary)" }}>
                {SUPPORT_EMAIL}
              </a>{" "}
              for a full refund.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    showToast("Message prepared. You can also email us directly.", "success");
  };

  return (
    <PublicLayout>
      <section style={{ padding: "48px 0" }}>
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card" style={{ padding: 28 }}>
            <h1 style={{ marginTop: 0 }}>Contact &amp; Founding Pilot Support</h1>
            <p style={{ color: "var(--color-text-secondary)" }}>
              Questions about ScopeGuard Lite or manual invoicing for the $49 Founding Pilot? Reach out at{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: "var(--color-primary)", fontWeight: 600 }}>
                {SUPPORT_EMAIL}
              </a>
              .
            </p>

            {submitted ? (
              <div className="alert alert-success">
                <span>
                  Thank you, {name || "there"}. Please click below to send your message directly to {SUPPORT_EMAIL}:{" "}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                      "ScopeGuard Lite Inquiry"
                    )}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`}
                    style={{ textDecoration: "underline", fontWeight: 600 }}
                  >
                    Open Email Client
                  </a>
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-name">Your name</label>
                  <input
                    id="contact-name"
                    className="form-input"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    className="form-input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@studio.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-msg">How can we help?</label>
                  <textarea
                    id="contact-msg"
                    className="form-textarea"
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your project or ask about the Founding Pilot..."
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Prepare Email Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
