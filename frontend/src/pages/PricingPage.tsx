import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { PublicLayout } from "../layouts/PublicLayout";

const PILOT_URL = (import.meta.env.VITE_PILOT_CHECKOUT_URL || "").trim();

export function PricingPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "56px 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", maxWidth: 660, margin: "0 auto 40px" }}>
            <span className="badge badge-blue" style={{ marginBottom: 12 }}>Pricing</span>
            <h1 style={{ margin: "0 0 12px", fontSize: "2.1rem", color: "var(--color-navy)" }}>
              Start free, upgrade only when it pays for itself
            </h1>
            <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
              A single documented change order typically recovers hundreds or thousands of dollars in unbilled work.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 18,
            }}
          >
            {/* Free */}
            <div className="card" style={{ display: "flex", flexDirection: "column" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "1.15rem" }}>Free</h2>
              <div style={{ fontSize: "2.1rem", fontWeight: 700, marginBottom: 8 }}>$0</div>
              <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Test ScopeGuard Lite on a live client project.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", flex: 1, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> 2 analysis credits</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> 1 project</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Basic reports &amp; approval link</li>
              </ul>
              <Link to="/register" className="btn btn-secondary" style={{ width: "100%" }}>
                Start Free
              </Link>
            </div>

            {/* Founding Pilot */}
            <div className="card" style={{ display: "flex", flexDirection: "column", borderColor: "var(--color-primary)", boxShadow: "var(--shadow-md)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Founding Pilot</h2>
                <span className="badge badge-blue">One-Time</span>
              </div>
              <div style={{ fontSize: "2.1rem", fontWeight: 700, marginBottom: 8 }}>$49</div>
              <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Hands-on pilot with founder-assisted proposal review.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", flex: 1, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Founder-assisted review</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> 1 project &amp; up to 3 new requests</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Editable report &amp; early access</li>
              </ul>
              {PILOT_URL ? (
                <a href={PILOT_URL} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ width: "100%" }}>
                  Join Founding Pilot
                </a>
              ) : (
                <Link to="/contact" className="btn btn-primary" style={{ width: "100%" }}>
                  Request Pilot Invoice
                </Link>
              )}
              {!PILOT_URL && (
                <p style={{ margin: "8px 0 0", fontSize: "0.78rem", color: "var(--color-text-muted)", textAlign: "center" }}>
                  Founding pilot payment setup coming soon — manual invoicing available.
                </p>
              )}
            </div>

            {/* Future Solo Pro */}
            <div className="card" style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Solo Pro</h2>
                <span className="badge badge-neutral">Planned</span>
              </div>
              <div style={{ fontSize: "2.1rem", fontWeight: 700, marginBottom: 8 }}>
                $19<span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--color-text-muted)" }}>/month</span>
              </div>
              <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                For active freelance developers and designers.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", flex: 1, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> More active projects</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Additional monthly analyses</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Saved project history &amp; approval tracking</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled style={{ width: "100%" }}>
                Billing Setup Coming Soon
              </button>
            </div>

            {/* Future Agency */}
            <div className="card" style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Agency</h2>
                <span className="badge badge-neutral">Planned</span>
              </div>
              <div style={{ fontSize: "2.1rem", fontWeight: 700, marginBottom: 8 }}>
                $29<span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--color-text-muted)" }}>/month</span>
              </div>
              <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                For studios and agencies managing multiple clients.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", flex: 1, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Higher monthly usage limits</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Multiple concurrent projects</li>
                <li><Check size={15} style={{ display: "inline", verticalAlign: "text-bottom", color: "var(--color-success)" }} /> Advanced approval history</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled style={{ width: "100%" }}>
                Billing Setup Coming Soon
              </button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
