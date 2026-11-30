import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, FolderKanban, Sparkles } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { ConfirmDialog } from "../components/Modal";
import { ProjectFormModal, ProjectFormValues } from "../components/ProjectFormModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { Pagination, Project } from "../types";
import { formatDate } from "../utils/format";

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 12, total: 0, pages: 1 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listProjects({ search, page, limit: 12 });
      setProjects(res.projects);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleSave = async (values: ProjectFormValues) => {
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        await api.updateProject(editing.id, values);
        showToast("Project updated.", "success");
      } else {
        await api.createProject(values);
        showToast("Project created.", "success");
      }
      setFormOpen(false);
      setEditing(null);
      await refreshUser();
      await loadProjects();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteProject(deleteTarget.id);
      showToast("Project deleted.", "info");
      setDeleteTarget(null);
      await refreshUser();
      await loadProjects();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to delete project.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Projects"
      actions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setEditing(null);
            setFormError("");
            setFormOpen(true);
          }}
        >
          <Plus size={16} /> New Project
        </button>
      }
    >
      {/* Search Bar */}
      <div className="card card-compact" style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Search size={18} color="var(--color-text-muted)" />
          <input
            type="search"
            className="form-input"
            style={{ border: "none", boxShadow: "none", minHeight: 36, padding: "4px 0" }}
            placeholder="Search by project name, client, or description..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
      </div>

      {loading && <LoadingSpinner label="Loading projects..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadProjects} />}

      {!loading && !error && projects.length === 0 && (
        <EmptyState
          icon={<FolderKanban size={24} />}
          title={search ? "No matching projects" : "No projects yet"}
          description={
            search
              ? "Try a different search keyword or clear the search box."
              : "Add your first client project and original scope agreement to begin."
          }
          action={
            !search && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditing(null);
                  setFormError("");
                  setFormOpen(true);
                }}
              >
                <Plus size={16} /> Create Project
              </button>
            )
          }
        />
      )}

      {!loading && !error && projects.length > 0 && (
        <>
          {/* Desktop Table */}
          <div className="card desktop-only">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Client</th>
                    <th>Currency</th>
                    <th>Analyses</th>
                    <th>Updated</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link
                          to={`/dashboard/projects/${p.id}`}
                          style={{ fontWeight: 600, color: "var(--color-navy)" }}
                        >
                          {p.project_name}
                        </Link>
                      </td>
                      <td>{p.client_name}</td>
                      <td>
                        <span className="badge badge-neutral">{p.currency}</span>
                      </td>
                      <td>{p.analyses_count ?? 0}</td>
                      <td style={{ color: "var(--color-text-muted)" }}>{formatDate(p.updated_at)}</td>
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                          <Link
                            to={`/dashboard/analyse?project=${p.id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Sparkles size={14} /> Analyse
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={`Edit ${p.project_name}`}
                            onClick={() => {
                              setEditing(p);
                              setFormError("");
                              setFormOpen(true);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={`Delete ${p.project_name}`}
                            onClick={() => setDeleteTarget(p)}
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

          {/* Mobile Cards */}
          <div className="mobile-only" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {projects.map((p) => (
              <div key={p.id} className="card card-compact">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <Link
                      to={`/dashboard/projects/${p.id}`}
                      style={{ fontWeight: 700, fontSize: "1rem", color: "var(--color-navy)" }}
                    >
                      {p.project_name}
                    </Link>
                    <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)", marginTop: 2 }}>
                      {p.client_name} • {p.currency}
                    </div>
                  </div>
                  <span className="badge badge-neutral">{p.analyses_count ?? 0} analyses</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <Link to={`/dashboard/analyse?project=${p.id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                    <Sparkles size={14} /> Analyse
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditing(p);
                      setFormError("");
                      setFormOpen(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setDeleteTarget(p)}
                  >
                    <Trash2 size={15} color="var(--color-danger)" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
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
              <span style={{ alignSelf: "center", fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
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

      <ProjectFormModal
        open={formOpen}
        initial={editing}
        loading={saving}
        error={formError}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`This will permanently delete "${deleteTarget?.project_name}" along with all linked scope analyses and client approval links.`}
        confirmLabel="Delete Project"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
