import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { api, ApiError } from "../services/api";
import { UsageResponse } from "../types";

export function UsageBillingPage() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getUsage();
        setData(res);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to load usage details.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const usage = data?.usage;

  return (
    <DashboardLayout title="Usage & Billing">
      {loading && <LoadingSpinner label="Loading plan details..." />}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && usage && (
        <div className="grid-2">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Current Plan</h2>
              <span className="badge badge-blue">{usage.plan_name}</span>
            </div>

            <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
              Analysis credits used: <strong>{usage.credits_used}</strong> of <strong>{usage.credits_limit}</strong>
            </p>

            <div
              style={{
                height: 10,
                borderRadius: 999,
                background: "var(--color-surface-subtle)",
                overflow: "hidden",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(100, (usage.credits_used / Math.max(1, usage.credits_limit)) * 100)}%`,
                  background: usage.credits_remaining > 0 ? "var(--color-primary)" : "var(--color-warning)",
                }}
              />
            </div>

            <div style={{ fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
              Remaining credits: <strong>{usage.credits_remaining}</strong> • Project limit:{" "}
              <strong>{usage.projects_limit}</strong>
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Upgrade to Founding Pilot</h2>
              <span className="badge badge-green">$49 One-Time</span>
            </div>
            <p style={{ margin: "0 0 14px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
              Includes founder-assisted scope review, 1 project, up to 3 new customer requests, editable report,
              and early access.
            </p>

            {usage.pilot_checkout_configured && usage.pilot_checkout_url ? (
              <a
                href={usage.pilot_checkout_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                Upgrade to Founding Pilot ($49)
              </a>
            ) : (
              <div>
                <div className="alert alert-info" style={{ marginBottom: 14 }}>
                  <span>
                    Founding pilot payment setup coming soon. Manual invoicing and onboarding are available today.
                  </span>
                </div>
                <Link to="/contact" className="btn btn-primary">
                  Request Manual Invoice
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
