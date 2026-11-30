import { Link } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";

const STEPS = [
  {
    num: "Step 1",
    title: "Add project",
    desc: "Enter your project name, client name, optional client email, currency (USD, GBP, AUD, CAD, etc.), and target timeline.",
  },
  {
    num: "Step 2",
    title: "Enter original project scope",
    desc: "Paste the deliverables, pages, integrations, and revision rounds agreed in your proposal or contract.",
  },
  {
    num: "Step 3",
    title: "Submit new customer request",
    desc: "When a client sends new feature ideas or extra revisions, paste their exact message into the Request Analysis page.",
  },
  {
    num: "Step 4",
    title: "Analyse the request",
    desc: "ScopeGuard compares the request against your original scope and highlights included items, possibly additional work, unclear items, and scope evidence.",
  },
  {
    num: "Step 5",
    title: "Review the generated change order",
    desc: "Edit deliverables, timeline, assumptions, exclusions, and enter your proposed additional price before saving or exporting as PDF.",
  },
  {
    num: "Step 6",
    title: "Share with the customer",
    desc: "Generate a secure, expiring client approval link so your customer can Approve, Decline, or Request Changes with optional notes.",
  },
];

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "56px 0" }}>
        <div className="container" style={{ maxWidth: 920 }}>
          <span className="badge badge-blue" style={{ marginBottom: 12 }}>Workflow</span>
          <h1 style={{ margin: "0 0 12px", fontSize: "2.1rem", color: "var(--color-navy)" }}>
            From new client message to signed-off change order in 6 simple steps
          </h1>
          <p style={{ margin: "0 0 32px", color: "var(--color-text-secondary)", fontSize: "1.05rem" }}>
            Designed so a first-time user can protect a live project in less than five minutes.
          </p>

          <div className="grid-2">
            {STEPS.map((s) => (
              <div key={s.num} className="card">
                <span className="badge badge-blue" style={{ marginBottom: 10 }}>{s.num}</span>
                <h2 style={{ margin: "0 0 8px", fontSize: "1.1rem", color: "var(--color-navy)" }}>
                  {s.title}
                </h2>
                <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.94rem" }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 36, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Create Free Account
            </Link>
            <Link to="/pricing" className="btn btn-secondary btn-lg">
              See Pricing
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
