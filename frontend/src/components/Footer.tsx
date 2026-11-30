import { Link } from "react-router-dom";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer
      style={{
        background: "var(--color-surface)",
        borderTop: "1px solid var(--color-border)",
        padding: "48px 0 calc(32px + var(--safe-bottom))",
      }}
    >
      <div className="container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "28px",
            marginBottom: "32px",
          }}
        >
          <div style={{ maxWidth: 280 }}>
            <Logo />
            <p style={{ marginTop: 12, color: "var(--color-text-secondary)", fontSize: "0.88rem" }}>
              Identify additional client requests, understand their impact, and create professional
              change-order proposals in minutes.
            </p>
          </div>

          <div>
            <h4 style={{ margin: "0 0 12px", fontSize: "0.88rem", color: "var(--color-navy)" }}>Product</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
              <Link to="/features">Features</Link>
              <Link to="/how-it-works">How It Works</Link>
              <Link to="/pricing">Pricing</Link>
              <Link to="/register">Start Free</Link>
            </div>
          </div>

          <div>
            <h4 style={{ margin: "0 0 12px", fontSize: "0.88rem", color: "var(--color-navy)" }}>Company & Legal</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms of Service</Link>
              <Link to="/refund-policy">Refund Policy</Link>
              <Link to="/contact">Contact</Link>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid var(--color-border)",
            paddingTop: 20,
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            fontSize: "0.82rem",
            color: "var(--color-text-muted)",
          }}
        >
          <span>© {new Date().getFullYear()} ScopeGuard Lite. All rights reserved.</span>
          <span>Advisory scope analysis &amp; documented proposal-approval workflow.</span>
        </div>
      </div>
    </footer>
  );
}
