import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Sparkles, Pencil, Trash2 } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { ConfirmDialog } from "../components/Modal";
import { ProjectFormModal, ProjectFormValues } from "../components/ProjectFormModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { Analysis, Project } from "../types";
import { formatDate, formatStatusLabel, getStatusBadgeClass } from "../utils/format";

export function ProjectDetailPage() {
  const { id = "" } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projRes, anaRes] = await Promise.all([
        api.getProject(id),
        api.listAnalyses({ project_id: id, limit: 25 }),
      ]);
      setProject(projRes.project);
      setAnalyses(anaRes.analyses);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load project.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleUpdate = async (values: ProjectFormValues) => {
    setSaving(true);
    setFormError("");
    try {
      const res = await api.updateProject(id, values);
      setProject(res.project);
      setEditOpen(false);
      showToast("Project updated.", "success");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not update project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteProject(id);
      showToast("Project deleted.", "info");
      await refreshUser();
      navigate("/dashboard/projects");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to delete project.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title={project ? project.project_name : "Project Details"}
      actions={
        project && (
          <Link to={`/dashboard/analyse?project=${project.id}`} className="btn btn-primary btn-sm">
            <Sparkles size={15} /> Analyse Request
          </Link>
        )
      }
    >
      <div style={{ marginBottom: 14 }}>
        <Link to="/dashboard/projects" className="btn btn-ghost btn-sm" style={{ paddingLeft: 6 }}>
          <ArrowLeft size={16} /> Back to My Projects
        </Link>
      </div>

      {loading && <LoadingSpinner label="Loading project..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadDetails} />}

      {!loading && project && (
        <div className="grid-2">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "1.15rem" }}>{project.project_name}</h2>
                <div style={{ fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
                  Client: <strong>{project.client_name}</strong>
                  {project.client_email ? ` (${project.client_email})` : ""}
                </div>
              </div>
              <span className="badge badge-blue">{project.currency}</span>
            </div>

            {project.project_description && (
              <p style={{ margin: "0 0 14px", color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                {project.project_description}
              </p>
            )}

            <div style={{ fontSize: "0.84rem", color: "var(--color-text-muted)", marginBottom: 16 }}>
              {project.start_date && <span>Start: {project.start_date} • </span>}
              {project.expected_completion_date && <span>Target: {project.expected_completion_date} • </span>}
              <span>Created {formatDate(project.created_at)}</span>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", color: "var(--color-text-muted)", marginBottom: 6 }}>
                Original Agreed Scope
              </div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                  background: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  padding: 14,
                }}
              >
                {project.original_scope}
              </pre>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setFormError("");
                  setEditOpen(true);
                }}
              >
                <Pencil size={14} /> Edit Project
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 size={14} color="var(--color-danger)" /> Delete
              </button>
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: "1.08rem" }}>Scope Analyses ({analyses.length})</h2>
              <Link to={`/dashboard/analyse?project=${project.id}`} className="btn btn-primary btn-sm">
                <Sparkles size={14} /> New Analysis
              </Link>
            </div>

            {analyses.length === 0 ? (
              <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                No client requests analysed for this project yet. Click &ldquo;New Analysis&rdquo; when your client asks for changes.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {analyses.map((a) => (
                  <Link
                    key={a.id}
                    to={`/dashboard/analyses/${a.id}`}
                    style={{
                      padding: "12px 14px",
                      border: "1px solid var(--color-border)",
                      borderRadius: 10,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: "var(--color-navy)" }}>
                        {a.change_order.title || "Change Order"}
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--color-text-muted)", marginTop: 2 }}>
                        {a.comparison_result.possibly_additional_items?.length || 0} possibly additional • {formatDate(a.created_at)}
                      </div>
                    </div>
                    <span className={getStatusBadgeClass(a.status)}>{formatStatusLabel(a.status)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ProjectFormModal
        open={editOpen}
        initial={project}
        loading={saving}
        error={formError}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete project?"
        description="This deletes the project and all linked scope analyses and approval links permanently."
        confirmLabel="Delete Project"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </DashboardLayout>
  );
}
