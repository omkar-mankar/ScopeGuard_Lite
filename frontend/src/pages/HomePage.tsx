import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  ShieldCheck,
  Clock,
  Send,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { PublicLayout } from "../layouts/PublicLayout";

const FAQS = [
  {
    q: "Does ScopeGuard Lite give legal advice or replace a contract?",
    a: "No. ScopeGuard Lite provides an advisory comparison between your documented scope text and new client messages, and helps draft a clear change-order proposal for your review. Always review and approve any proposal before sending it to your client.",
  },
  {
    q: "What if I haven't connected an OpenAI-compatible API key yet?",
    a: "When no AI_API_KEY is configured on the server, ScopeGuard Lite automatically runs a transparent Demonstration Mode with deterministic scope matching and labels every output clearly as demo output.",
  },
  {
    q: "Do my clients need an account to approve a change order?",
    a: "No. When you share a change order, ScopeGuard generates a unique secure approval link. Your client opens that link, reviews the proposed work, timeline, and price, and clicks Approve, Decline, or Request Changes.",
  },
  {
    q: "Is my client project data kept private?",
    a: "Yes. Every project, scope agreement, and analysis is isolated to your authenticated account. Shared approval links only show the finalized change-order summary and never expose your full original contract or internal notes.",
  },
  {
    q: "Can I install ScopeGuard Lite on my phone?",
    a: "Yes. ScopeGuard Lite is an installable Progressive Web App (PWA) built for Chrome on Android and Safari (Share > Add to Home Screen) on iPhone.",
  },
];

export function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout>
      {/* 1. Hero Section */}
      <section style={{ padding: "64px 0 56px", background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)" }}>
        <div className="container" style={{ textAlign: "center", maxWidth: 840 }}>
          <span className="badge badge-blue" style={{ marginBottom: 16 }}>
            <Sparkles size={14} /> Built for freelancers, studios &amp; agencies
          </span>
          <h1
            style={{
              margin: "0 0 18px",
              fontSize: "clamp(2rem, 5vw, 3.25rem)",
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "var(--color-navy)",
            }}
          >
            Stop Losing Money to Scope Creep.
          </h1>
          <p
            style={{
              margin: "0 auto 28px",
              maxWidth: 640,
              fontSize: "clamp(1.02rem, 2.2vw, 1.2rem)",
              color: "var(--color-text-secondary)",
            }}
          >
            Compare client requests with your original project scope and create professional
            change-order proposals with AI.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Start Free <ArrowRight size={18} />
            </Link>
            <a href="#product-preview" className="btn btn-secondary btn-lg">
              View Demo
            </a>
          </div>
          <p style={{ marginTop: 14, fontSize: "0.84rem", color: "var(--color-text-muted)" }}>
            Start with 2 free scope analyses • No credit card required
          </p>
        </div>
      </section>

      {/* 2. Problem Section */}
      <section style={{ padding: "52px 0", borderTop: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
        <div className="container">
          <div style={{ maxWidth: 680, marginBottom: 32 }}>
            <h2 style={{ margin: "0 0 10px", fontSize: "1.75rem", color: "var(--color-navy)" }}>
              Why “just one quick extra” costs freelancers thousands
            </h2>
            <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
              Clients rarely mean harm when they ask for extra pages, payment integrations, or new workflows.
              The problem is having no fast, neutral way to document the difference from your original scope.
            </p>
          </div>
          <div className="grid-3">
            <div className="card">
              <AlertTriangle size={22} color="var(--color-warning)" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 8px", fontSize: "1.05rem" }}>Unbilled extra hours</h3>
              <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                Small requests pile up mid-sprint and turn fixed-fee projects into unprofitable overtime.
              </p>
            </div>
            <div className="card">
              <Clock size={22} color="var(--color-primary)" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 8px", fontSize: "1.05rem" }}>Awkward scope conversations</h3>
              <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                Digging through old emails and proposals to prove what was agreed wastes hours and creates friction.
              </p>
            </div>
            <div className="card">
              <FileCheck2 size={22} color="var(--color-success)" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 8px", fontSize: "1.05rem" }}>Missing written approvals</h3>
              <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                Without a clear change-order record, timelines slip and clients dispute extra charges at invoicing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How ScopeGuard Works */}
      <section style={{ padding: "56px 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 36px" }}>
            <h2 style={{ margin: "0 0 10px", fontSize: "1.75rem", color: "var(--color-navy)" }}>
              How ScopeGuard Lite works
            </h2>
            <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
              Identify additional client requests, understand their impact, and create professional
              change-order proposals in minutes.
            </p>
          </div>
          <div className="grid-3">
            {[
              {
                step: "01",
                title: "Save original project scope",
                desc: "Create a project once with the agreed deliverables, revision rounds, and currency.",
              },
              {
                step: "02",
                title: "Compare new client request",
                desc: "Paste the client's email or chat message. ScopeGuard highlights included, unclear, and possibly additional items with verbatim scope evidence.",
              },
              {
                step: "03",
                title: "Edit & share change order",
                desc: "Add your price and timeline, export a print-ready PDF, or send a secure client approval link.",
              },
            ].map((item) => (
              <div key={item.step} className="card">
                <span className="badge badge-blue" style={{ marginBottom: 12 }}>
                  Step {item.step}
                </span>
                <h3 style={{ margin: "0 0 8px", fontSize: "1.08rem" }}>{item.title}</h3>
                <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Main Features */}
      <section style={{ padding: "56px 0", background: "var(--color-surface)", borderTop: "1px solid var(--color-border)" }}>
        <div className="container">
          <h2 style={{ margin: "0 0 28px", fontSize: "1.75rem", color: "var(--color-navy)" }}>
            Everything required to protect project margins
          </h2>
          <div className="grid-2">
            {[
              {
                icon: Sparkles,
                title: "Evidence-backed scope comparison",
                desc: "Separates included tasks, unclear items needing clarification, and possibly additional work—quoting exact lines from your original scope.",
              },
              {
                icon: FileCheck2,
                title: "Editable change-order builder",
                desc: "Customize deliverables, assumptions, exclusions, timeline, and your own pricing before sharing or printing to PDF.",
              },
              {
                icon: Send,
                title: "Frictionless client approval links",
                desc: "Clients open a clean link with zero sign-up to Approve, Decline, or Request Changes with timestamped comments.",
              },
              {
                icon: ShieldCheck,
                title: "Private, advisory-first design",
                desc: "Never invents fake contract clauses or binding prices. Your private agreement and internal notes stay hidden from approval links.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card" style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: "var(--color-primary-soft)",
                      color: "var(--color-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>{feat.title}</h3>
                    <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Product Dashboard Preview */}
      <section id="product-preview" style={{ padding: "56px 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", maxWidth: 660, margin: "0 auto 28px" }}>
            <span className="badge badge-neutral" style={{ marginBottom: 10 }}>
              Interactive Example Output
            </span>
            <h2 style={{ margin: "0 0 10px", fontSize: "1.75rem", color: "var(--color-navy)" }}>
              See how ScopeGuard turns a vague message into a clear proposal
            </h2>
          </div>

          <div className="card" style={{ padding: 24, boxShadow: "var(--shadow-md)" }}>
            <div className="grid-2" style={{ marginBottom: 20 }}>
              <div style={{ background: "var(--color-bg)", padding: 16, borderRadius: 10, border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-muted)", marginBottom: 8 }}>
                  Original Scope
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: "var(--color-charcoal)", fontSize: "0.9rem" }}>
                  <li>Five website pages</li>
                  <li>Responsive design</li>
                  <li>Contact form</li>
                  <li>Two revision rounds</li>
                </ul>
              </div>
              <div style={{ background: "var(--color-bg)", padding: 16, borderRadius: 10, border: "1px solid var(--color-border)" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-muted)", marginBottom: 8 }}>
                  New Client Request
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: "var(--color-charcoal)", fontSize: "0.9rem" }}>
                  <li>Add five additional pages</li>
                  <li>Integrate Stripe payment gateway</li>
                  <li>Create a customer dashboard</li>
                </ul>
              </div>
            </div>

            <div className="grid-3">
              <div style={{ background: "var(--color-success-soft)", border: "1px solid var(--color-success-border)", borderRadius: 10, padding: 14 }}>
                <span className="badge badge-green" style={{ marginBottom: 8 }}>Included Items</span>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "#14532d" }}>
                  Responsive layout styling for the original 5 pages and contact form remain covered.
                </p>
              </div>
              <div style={{ background: "var(--color-warning-soft)", border: "1px solid var(--color-warning-border)", borderRadius: 10, padding: 14 }}>
                <span className="badge badge-orange" style={{ marginBottom: 8 }}>Possibly Additional (3)</span>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "#9a3412" }}>
                  5 extra pages, Stripe checkout integration, and a logged-in customer dashboard appear outside the 5-page scope.
                </p>
              </div>
              <div style={{ background: "var(--color-primary-soft)", border: "1px solid var(--color-primary-border)", borderRadius: 10, padding: 14 }}>
                <span className="badge badge-blue" style={{ marginBottom: 8 }}>Change Order Ready</span>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "#1e3a8a" }}>
                  Generates deliverables, assumptions, timeline estimate, and a shareable approval link where you set the price.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing */}
      <section style={{ padding: "56px 0", background: "var(--color-surface)", borderTop: "1px solid var(--color-border)" }}>
        <div className="container">
          <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 32px" }}>
            <h2 style={{ margin: "0 0 10px", fontSize: "1.75rem", color: "var(--color-navy)" }}>
              Simple pricing for solo founders &amp; small teams
            </h2>
            <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>
              Start free with two full analyses, or join the Founding Pilot.
            </p>
          </div>
          <div className="grid-3">
            <div className="card">
              <h3 style={{ margin: "0 0 6px" }}>Free</h3>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 12 }}>$0</div>
              <ul style={{ paddingLeft: 18, color: "var(--color-text-secondary)", fontSize: "0.92rem", marginBottom: 20 }}>
                <li>2 scope analysis credits</li>
                <li>1 active project</li>
                <li>Editable change-order &amp; PDF print</li>
              </ul>
              <Link to="/register" className="btn btn-secondary" style={{ width: "100%" }}>
                Start Free
              </Link>
            </div>

            <div className="card" style={{ borderColor: "var(--color-primary)", boxShadow: "var(--shadow-md)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>Founding Pilot</h3>
                <span className="badge badge-blue">One-Time</span>
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 12 }}>$49</div>
              <ul style={{ paddingLeft: 18, color: "var(--color-text-secondary)", fontSize: "0.92rem", marginBottom: 20 }}>
                <li>Founder-assisted onboarding review</li>
                <li>1 project &amp; up to 3 new requests</li>
                <li>Editable proposal &amp; approval links</li>
              </ul>
              <Link to="/pricing" className="btn btn-primary" style={{ width: "100%" }}>
                View Founding Pilot
              </Link>
            </div>

            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>Solo Pro / Agency</h3>
                <span className="badge badge-neutral">Coming Soon</span>
              </div>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 12 }}>
                $19<span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--color-text-muted)" }}>/mo</span>
              </div>
              <ul style={{ paddingLeft: 18, color: "var(--color-text-secondary)", fontSize: "0.92rem", marginBottom: 20 }}>
                <li>Multiple projects &amp; higher limits</li>
                <li>Full saved project history</li>
                <li>Agency tier at $29/month</li>
              </ul>
              <Link to="/pricing" className="btn btn-secondary" style={{ width: "100%" }}>
                Compare Plans
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section style={{ padding: "56px 0" }}>
        <div className="container" style={{ maxWidth: 780 }}>
          <h2 style={{ margin: "0 0 24px", textAlign: "center", fontSize: "1.75rem", color: "var(--color-navy)" }}>
            Frequently asked questions
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="card card-compact">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: "100%",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      textAlign: "left",
                      cursor: "pointer",
                      color: "var(--color-navy)",
                      fontWeight: 600,
                      fontSize: "0.98rem",
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && (
                    <p style={{ margin: "10px 0 0", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section style={{ padding: "48px 0 64px" }}>
        <div className="container">
          <div
            className="card"
            style={{
              background: "var(--color-navy)",
              color: "#ffffff",
              textAlign: "center",
              padding: "40px 24px",
            }}
          >
            <CheckCircle2 size={32} color="#60a5fa" style={{ margin: "0 auto 12px" }} />
            <h2 style={{ margin: "0 0 10px", fontSize: "1.75rem" }}>
              Turn every extra client request into clear revenue
            </h2>
            <p style={{ margin: "0 auto 22px", maxWidth: 560, color: "#cbd5e1" }}>
              Create your first project in under two minutes and run your first scope comparison free.
            </p>
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started Free <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
