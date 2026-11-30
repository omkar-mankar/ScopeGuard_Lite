import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Trash2, FileText } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { ConfirmDialog } from "../components/Modal";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { Analysis, Pagination } from "../types";
import { formatCurrency, formatDate, formatStatusLabel, getStatusBadgeClass } from "../utils/format";

export function ChangeRequestsPage() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 12, total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Analysis | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { showToast } = useToast();

  const loadAnalyses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listAnalyses({ status: statusFilter || undefined, page, limit: 12 });
      setAnalyses(res.analyses);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load change requests.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadAnalyses();
  }, [loadAnalyses]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAnalysis(deleteTarget.id);
      showToast("Change request deleted.", "info");
      setDeleteTarget(null);
      await loadAnalyses();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not delete analysis.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Change Requests"
      actions={
        <Link to="/dashboard/analyse" className="btn btn-primary btn-sm">
          <Sparkles size={15} /> New Analysis
        </Link>
      }
    >
      <div className="card card-compact" style={{ marginBottom: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <label htmlFor="status-filter" style={{ fontSize: "0.88rem", fontWeight: 600 }}>
          Status:
        </label>
        <select
          id="status-filter"
          className="form-select"
          style={{ width: "auto", minWidth: 180, minHeight: 38 }}
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="reviewed">Reviewed</option>
          <option value="shared">Shared with Client</option>
          <option value="approved">Approved</option>
          <option value="changes_requested">Changes Requested</option>
          <option value="declined">Declined</option>
        </select>
      </div>

      {loading && <LoadingSpinner label="Loading change requests..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadAnalyses} />}

      {!loading && !error && analyses.length === 0 && (
        <EmptyState
          icon={<FileText size={24} />}
          title="No change requests yet"
          description="Analyse a new client request on any project to generate an editable change-order proposal."
          action={
            <Link to="/dashboard/analyse" className="btn btn-primary">
              <Sparkles size={16} /> Run First Analysis
            </Link>
          }
        />
      )}

      {!loading && !error && analyses.length > 0 && (
        <>
          <div className="card desktop-only">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Proposal Title</th>
                    <th>Project</th>
                    <th>Additional Items</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {analyses.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link
                          to={`/dashboard/analyses/${a.id}`}
                          style={{ fontWeight: 600, color: "var(--color-navy)" }}
                        >
                          {a.change_order.title || "Change Order"}
                        </Link>
                      </td>
                      <td>{a.project_name}</td>
                      <td>{a.comparison_result.possibly_additional_items?.length || 0}</td>
                      <td>{formatCurrency(a.change_order.additional_price, a.change_order.currency)}</td>
                      <td>
                        <span className={getStatusBadgeClass(a.status)}>{formatStatusLabel(a.status)}</span>
                      </td>
                      <td style={{ color: "var(--color-text-muted)" }}>{formatDate(a.created_at)}</td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <Link to={`/dashboard/analyses/${a.id}`} className="btn btn-secondary btn-sm">
                            Open
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Delete change request"
                            onClick={() => setDeleteTarget(a)}
                          >
                            <Trash2 size={15} color="var(--color-danger)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mobile-only" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {analyses.map((a) => (
              <div key={a.id} className="card card-compact">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <Link to={`/dashboard/analyses/${a.id}`} style={{ fontWeight: 700, color: "var(--color-navy)" }}>
                      {a.change_order.title || "Change Order"}
                    </Link>
                    <div style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", marginTop: 2 }}>
                      {a.project_name} • {formatCurrency(a.change_order.additional_price, a.change_order.currency)}
                    </div>
                  </div>
                  <span className={getStatusBadgeClass(a.status)}>{formatStatusLabel(a.status)}</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <Link to={`/dashboard/analyses/${a.id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                    Review &amp; Edit
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(a)}>
                    <Trash2 size={15} color="var(--color-danger)" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span style={{ alignSelf: "center", fontSize: "0.88rem" }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete change request?"
        description="This permanently removes the analysis, change order draft, and any shared customer approval links."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
