import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Ban } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { ConfirmDialog } from "../components/Modal";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { ApprovalRecord } from "../types";
import { formatCurrency, formatDate, formatStatusLabel, getStatusBadgeClass } from "../utils/format";

export function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<ApprovalRecord | null>(null);
  const [revoking, setRevoking] = useState(false);
  const { showToast } = useToast();

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listApprovals();
      setApprovals(res.approvals);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load approval links.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await api.revokeApproval(revokeTarget.id);
      showToast("Approval link revoked.", "info");
      setRevokeTarget(null);
      await loadApprovals();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not revoke link.", "error");
    } finally {
      setRevoking(false);
    }
  };

  return (
    <DashboardLayout title="Customer Approvals">
      {loading && <LoadingSpinner label="Loading customer approvals..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadApprovals} />}

      {!loading && !error && approvals.length === 0 && (
        <EmptyState
          icon={<CheckCircle2 size={24} />}
          title="No approval links shared yet"
          description="Open any change request and click 'Share with Client' to generate a secure, expiring approval link."
          action={
            <Link to="/dashboard/analyses" className="btn btn-primary">
              View Change Requests
            </Link>
          }
        />
      )}

      {!loading && !error && approvals.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {approvals.map((ap) => (
            <div key={ap.id} className="card card-compact">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <Link
                    to={`/dashboard/analyses/${ap.analysis_id}`}
                    style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-navy)" }}
                  >
                    {ap.proposal_title}
                  </Link>
                  <div style={{ fontSize: "0.86rem", color: "var(--color-text-secondary)", marginTop: 2 }}>
                    {ap.project_name} • {formatCurrency(ap.additional_price, ap.currency)} • Expires {formatDate(ap.expires_at)}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className={getStatusBadgeClass(ap.status)}>{formatStatusLabel(ap.status)}</span>
                  {ap.status === "pending" && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setRevokeTarget(ap)}
                    >
                      <Ban size={14} /> Revoke
                    </button>
                  )}
                </div>
              </div>
              {ap.customer_comment && (
                <div
                  style={{
                    marginTop: 10,
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: "var(--color-bg)",
                    border: "1px solid var(--color-border)",
                    fontSize: "0.88rem",
                  }}
                >
                  <strong>Client comment:</strong> {ap.customer_comment}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke approval link?"
        description="Your client will no longer be able to open or respond to this approval link."
        confirmLabel="Revoke Link"
        danger
        loading={revoking}
        onConfirm={handleRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </DashboardLayout>
  );
}
