import { Link } from "react-router-dom";
import { Sparkles, CheckSquare, Quote, FileEdit, Link2, History } from "lucide-react";
import { PublicLayout } from "../layouts/PublicLayout";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Scope Comparison",
    desc: "Compare new client requests directly against your stored project agreement using structured server-side AI or transparent Demo Mode.",
  },
  {
    icon: CheckSquare,
    title: "Included & Additional Task Identification",
    desc: "Separates requests clearly covered by your original scope, items that appear additional, and ambiguous items needing clarification.",
  },
  {
    icon: Quote,
    title: "Original Scope Evidence",
    desc: "Quotes verbatim lines from your documented scope so every conversation stays factual, calm, and grounded in what was agreed.",
  },
  {
    icon: FileEdit,
    title: "Change-Order Generation & Editor",
    desc: "Drafts deliverables, assumptions, exclusions, and timeline notes. You always set or approve the final price before sharing.",
  },
  {
    icon: Link2,
    title: "Customer Approval Links",
    desc: "Share a cryptographically random, expiring link where clients can Approve, Decline, or Request Changes without creating an account.",
  },
  {
    icon: History,
    title: "Project & Approval History",
    desc: "Keep every project, scope document, change order, and timestamped client response organized in one searchable workspace.",
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <section style={{ padding: "56px 0" }}>
        <div className="container">
          <div style={{ maxWidth: 680, marginBottom: 36 }}>
            <span className="badge badge-blue" style={{ marginBottom: 12 }}>Features</span>
            <h1 style={{ margin: "0 0 12px", fontSize: "2.1rem", color: "var(--color-navy)" }}>
              Built for fast, fair scope documentation
            </h1>
            <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "1.05rem" }}>
              ScopeGuard Lite removes the guesswork and awkwardness from handling mid-project client requests.
            </p>
          </div>

          <div className="grid-3">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card">
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      background: "var(--color-primary-soft)",
                      color: "var(--color-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h2 style={{ margin: "0 0 8px", fontSize: "1.08rem", color: "var(--color-navy)" }}>
                    {item.title}
                  </h2>
                  <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 40, textAlign: "center" }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Try It Free — 2 Analyses Included
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
