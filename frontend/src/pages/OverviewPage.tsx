import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Sparkles, ArrowRight, FolderKanban } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { EmptyState } from "../components/EmptyState";
import { ProjectFormModal, ProjectFormValues } from "../components/ProjectFormModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { UsageResponse } from "../types";
import { formatActivityAction, formatDate, formatStatusLabel, getStatusBadgeClass } from "../utils/format";

export function OverviewPage() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getUsage();
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProject = async (values: ProjectFormValues) => {
    setCreating(true);
    setFormError("");
    try {
      const res = await api.createProject(values);
      setModalOpen(false);
      showToast("Project created!", "success");
      await refreshUser();
      navigate(`/dashboard/projects/${res.project.id}`);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not create project.");
    } finally {
      setCreating(false);
    }
  };

  const summary = data?.summary;

  return (
    <DashboardLayout
      title="Overview"
      actions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setFormError("");
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> Quick Create Project
        </button>
      }
    >
      {loading && <LoadingSpinner label="Loading workspace metrics..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadData} />}

      {!loading && data && summary && (
        <>
          {/* Summary Cards */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            <div className="card card-compact">
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                Total Projects
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, marginTop: 6, color: "var(--color-navy)" }}>
                {summary.total_projects}
              </div>
            </div>

            <div className="card card-compact">
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                Total Analyses
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, marginTop: 6, color: "var(--color-navy)" }}>
                {summary.total_analyses}
              </div>
            </div>

            <div className="card card-compact">
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                Additional Requests Identified
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, marginTop: 6, color: "var(--color-warning)" }}>
                {summary.additional_requests_identified}
              </div>
            </div>

            <div className="card card-compact">
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                Customer Approvals
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, marginTop: 6, color: "var(--color-success)" }}>
                {summary.customer_approvals}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", marginTop: 2 }}>
                {summary.pending_approvals} pending
              </div>
            </div>

            <div className="card card-compact">
              <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 600 }}>
                Remaining Free Credits
              </div>
              <div style={{ fontSize: "1.75rem", fontWeight: 700, marginTop: 6, color: "var(--color-primary)" }}>
                {summary.remaining_free_credits}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", marginTop: 2 }}>
                Plan: {data.usage.plan_name}
              </div>
            </div>
          </div>

          {summary.total_projects === 0 ? (
            <EmptyState
              icon={<FolderKanban size={24} />}
              title="Create your first project to start catching scope creep"
              description="Save your agreed project scope once, then compare any new client request in seconds."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
                  <Plus size={16} /> Create Your First Project
                </button>
              }
            />
          ) : (
            <div className="grid-2">
              {/* Recent Projects */}
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h2 style={{ margin: 0, fontSize: "1.02rem" }}>Recent Projects</h2>
                  <Link to="/dashboard/projects" style={{ fontSize: "0.85rem", color: "var(--color-primary)", fontWeight: 600 }}>
                    View all
                  </Link>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {data.recent_projects.map((p) => (
                    <Link
                      key={p.id}
                      to={`/dashboard/projects/${p.id}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: "var(--color-navy)" }}>{p.project_name}</div>
                        <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                          Client: {p.client_name} • {p.currency}
                        </div>
                      </div>
                      <ArrowRight size={16} color="var(--color-text-muted)" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recent Analyses */}
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h2 style={{ margin: 0, fontSize: "1.02rem" }}>Recent Analyses</h2>
                  <Link to="/dashboard/analyse" className="btn btn-secondary btn-sm">
                    <Sparkles size={14} /> New Analysis
                  </Link>
                </div>
                {data.recent_analyses.length === 0 ? (
                  <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                    No analyses run yet. Select a project and compare your first client request.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {data.recent_analyses.map((a) => (
                      <Link
                        key={a.id}
                        to={`/dashboard/analyses/${a.id}`}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: "var(--color-navy)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {a.change_order.title || a.project_name}
                          </div>
                          <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                            {a.comparison_result.possibly_additional_items?.length || 0} possibly additional • {formatDate(a.created_at)}
                          </div>
                        </div>
                        <span className={getStatusBadgeClass(a.status)}>{formatStatusLabel(a.status)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Approvals & Activity */}
              <div className="card" style={{ gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h2 style={{ margin: 0, fontSize: "1.02rem" }}>Recent Activity</h2>
                  <Link to="/dashboard/approvals" style={{ fontSize: "0.85rem", color: "var(--color-primary)", fontWeight: 600 }}>
                    {summary.pending_approvals} pending approval(s) →
                  </Link>
                </div>
                {data.recent_activity.length === 0 ? (
                  <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                    Activity will appear here as you create projects, run analyses, and share change orders.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {data.recent_activity.map((act) => (
                      <div
                        key={act.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 8,
                          fontSize: "0.88rem",
                          paddingBottom: 8,
                          borderBottom: "1px solid var(--color-border)",
                        }}
                      >
                        <span>
                          <strong>{formatActivityAction(act.action)}</strong>
                          {act.details ? ` — ${act.details}` : ""}
                        </span>
                        <span style={{ color: "var(--color-text-muted)", fontSize: "0.82rem" }}>
                          {formatDate(act.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ProjectFormModal
        open={modalOpen}
        loading={creating}
        error={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </DashboardLayout>
  );
}
