import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Sparkles, FolderPlus, Info } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { Project } from "../types";

const SAMPLE_REQUEST = `- Add five additional pages
- Integrate Stripe payment gateway
- Create a customer dashboard`;

export function NewAnalysisPage() {
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get("project") || "";

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState(initialProjectId);
  const [requestText, setRequestText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await api.listProjects({ limit: 50 });
        if (!active) return;
        setProjects(res.projects);
        if (!selectedId && res.projects.length > 0) {
          setSelectedId(res.projects[0].id);
        }
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : "Failed to load projects.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedId]);

  const selectedProject = projects.find((p) => p.id === selectedId);

  const handleAnalyse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await api.analyseRequest(selectedId, requestText);
      await refreshUser();
      showToast("Scope analysis complete! Review your change order below.", "success");
      navigate(`/dashboard/analyses/${res.analysis.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Analysis failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="New Request Analysis">
      {loading && <LoadingSpinner label="Loading your projects..." />}
      {!loading && error && projects.length === 0 && <ErrorBanner message={error} />}

      {!loading && projects.length === 0 && !error && (
        <EmptyState
          icon={<FolderPlus size={24} />}
          title="Add a project before running an analysis"
          description="You need an existing project with its original scope so ScopeGuard Lite can compare the new client request."
          action={
            <Link to="/dashboard/projects" className="btn btn-primary">
              Go to My Projects
            </Link>
          }
        />
      )}

      {!loading && projects.length > 0 && (
        <div className="grid-2">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Submit Client Request</h2>
              <span className="badge badge-blue">
                {user?.credits_remaining ?? 0} analysis credit(s) left
              </span>
            </div>

            {user && user.credits_remaining <= 0 && (
              <div className="alert alert-warning" style={{ marginBottom: 16 }}>
                <span>
                  You have used all available analysis credits on your {user.plan_name} plan.{" "}
                  <Link to="/dashboard/billing" style={{ fontWeight: 700, textDecoration: "underline" }}>
                    View upgrade options
                  </Link>
                  .
                </span>
              </div>
            )}

            {error && (
              <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAnalyse}>
              <div className="form-group">
                <label className="form-label" htmlFor="na-project">Select project *</label>
                <select
                  id="na-project"
                  className="form-select"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.project_name} ({p.client_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <label className="form-label" htmlFor="na-request">New customer request *</label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ minHeight: 28, padding: "2px 8px", fontSize: "0.78rem" }}
                    onClick={() => setRequestText(SAMPLE_REQUEST)}
                  >
                    Insert sample request
                  </button>
                </div>
                <textarea
                  id="na-request"
                  className="form-textarea"
                  style={{ minHeight: 160 }}
                  required
                  minLength={5}
                  value={requestText}
                  onChange={(e) => setRequestText(e.target.value)}
                  placeholder="Paste the client's email, Slack message, or list of requested additions..."
                />
                <span className="form-hint">
                  Tip: One task or sentence per line produces the clearest itemized comparison.
                </span>
              </div>

              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: "0.84rem" }}>
                  AI analysis is advisory only. You will review, edit, set pricing, and approve the change order before anything is shared.
                </span>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: "100%" }}
                disabled={submitting || (user?.credits_remaining ?? 0) <= 0}
              >
                <Sparkles size={18} />
                {submitting ? "Analysing Request..." : "Analyse Request"}
              </button>
            </form>
          </div>

          <div className="card">
            <h2 style={{ margin: "0 0 10px", fontSize: "1.08rem" }}>Original Project Scope Reference</h2>
            {selectedProject ? (
              <>
                <div style={{ fontSize: "0.86rem", color: "var(--color-text-muted)", marginBottom: 12 }}>
                  {selectedProject.project_name} • Client: {selectedProject.client_name} • {selectedProject.currency}
                </div>
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    fontFamily: "inherit",
                    fontSize: "0.9rem",
                    background: "var(--color-bg)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 10,
                    padding: 16,
                  }}
                >
                  {selectedProject.original_scope}
                </pre>
              </>
            ) : (
              <p style={{ color: "var(--color-text-muted)" }}>Select a project to inspect its scope.</p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
