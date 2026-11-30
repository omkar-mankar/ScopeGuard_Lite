import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, XCircle, MessageSquareWarning, ShieldCheck } from "lucide-react";
import { Logo } from "../components/Logo";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { api, ApiError } from "../services/api";
import { PublicApprovalPayload } from "../types";
import { formatCurrency, formatDate, formatStatusLabel, getStatusBadgeClass } from "../utils/format";

export function PublicApprovalPage() {
  const { token = "" } = useParams();
  const [data, setData] = useState<PublicApprovalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadProposal = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getPublicApproval(token);
      setData(res);
      setComment(res.approval.customer_comment || "");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load proposal.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProposal();
  }, [loadProposal]);

  const handleRespond = async (action: "approved" | "declined" | "changes_requested") => {
    setSubmitting(true);
    setError("");
    try {
      const res = await api.respondPublicApproval(token, {
        action,
        customer_comment: comment,
      });
      setData((prev) => (prev ? { ...prev, approval: res.approval } : prev));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to record response.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)", paddingBottom: "calc(40px + var(--safe-bottom))" }}>
      <header className="public-header">
        <div className="container public-header-inner">
          <Logo />
          <span className="badge badge-neutral">
            <ShieldCheck size={14} /> Documented Proposal Review
          </span>
        </div>
      </header>

      <main className="container" style={{ maxWidth: 820, paddingTop: 28 }}>
        {loading && <LoadingSpinner label="Loading change-order proposal..." />}
        {!loading && error && !data && (
          <div className="card" style={{ padding: 28 }}>
            <ErrorBanner message={error} />
          </div>
        )}

        {!loading && data && (
          <div className="card" style={{ padding: 28 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
                paddingBottom: 18,
                borderBottom: "1px solid var(--color-border)",
                marginBottom: 20,
              }}
            >
              <div>
                <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                  Prepared by {data.proposal.freelancer_name}
                </div>
                <h1 style={{ margin: "4px 0 4px", fontSize: "1.45rem", color: "var(--color-navy)" }}>
                  {data.proposal.title}
                </h1>
                <div style={{ fontSize: "0.92rem", color: "var(--color-text-secondary)" }}>
                  Project: <strong>{data.proposal.project_name}</strong>
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <span className={getStatusBadgeClass(data.approval.status)}>
                  {formatStatusLabel(data.approval.status)}
                </span>
                <div style={{ marginTop: 8, fontSize: "1.4rem", fontWeight: 700, color: "var(--color-primary)" }}>
                  {formatCurrency(data.proposal.additional_price, data.proposal.currency)}
                </div>
              </div>
            </div>

            {error && (
              <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                <span>{error}</span>
              </div>
            )}

            <div style={{ marginBottom: 18 }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Reason for Change</h2>
              <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>{data.proposal.reason_for_change}</p>
            </div>

            <div className="grid-2" style={{ marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Proposed Additional Work</h2>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {data.proposal.new_requested_work.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Deliverables</h2>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {data.proposal.deliverables.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Expected Additional Timeline</h2>
              <p style={{ margin: 0 }}>{data.proposal.estimated_additional_timeline}</p>
            </div>

            <div className="grid-2" style={{ marginBottom: 22 }}>
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Assumptions</h2>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: "0.92rem", color: "var(--color-text-secondary)" }}>
                  {data.proposal.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>Exclusions</h2>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: "0.92rem", color: "var(--color-text-secondary)" }}>
                  {data.proposal.exclusions.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            </div>

            {data.approval.status !== "pending" && (
              <div className="alert alert-success" style={{ marginBottom: 18 }}>
                <span>
                  Response recorded: <strong>{formatStatusLabel(data.approval.status)}</strong>
                  {data.approval.responded_at ? ` on ${formatDate(data.approval.responded_at)}` : ""}. You may update
                  your response below before the link expires ({formatDate(data.approval.expires_at)}).
                </span>
              </div>
            )}

            <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: 18 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="cust-comment">
                  Optional comment for {data.proposal.freelancer_name}
                </label>
                <textarea
                  id="cust-comment"
                  className="form-textarea"
                  style={{ minHeight: 90 }}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add any feedback, billing contact notes, or requested adjustments..."
                />
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={submitting}
                  onClick={() => handleRespond("approved")}
                >
                  <CheckCircle2 size={17} /> Approve Proposal
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => handleRespond("changes_requested")}
                >
                  <MessageSquareWarning size={17} /> Request Changes
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={submitting}
                  onClick={() => handleRespond("declined")}
                >
                  <XCircle size={17} /> Decline Proposal
                </button>
              </div>

              <p style={{ margin: "14px 0 0", fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                This page records your documented proposal response for project management purposes and is not a
                legally certified electronic signature service.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
