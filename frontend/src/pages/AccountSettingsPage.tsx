import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Trash2 } from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { ConfirmDialog } from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { formatDate } from "../utils/format";

export function AccountSettingsPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scopeguard-lite-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Your data export has downloaded.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Export failed.", "error");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.deleteAccount();
      setUser(null);
      showToast("Your account and all data have been permanently deleted.", "info");
      navigate("/");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not delete account.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout title="Account Settings">
      <div className="grid-2">
        <div className="card">
          <h2 style={{ margin: "0 0 12px", fontSize: "1.08rem" }}>Profile Information</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.94rem" }}>
            <div>
              <span style={{ color: "var(--color-text-muted)" }}>Name: </span>
              <strong>{user?.full_name}</strong>
            </div>
            <div>
              <span style={{ color: "var(--color-text-muted)" }}>Email: </span>
              <strong>{user?.email}</strong>
            </div>
            <div>
              <span style={{ color: "var(--color-text-muted)" }}>Plan: </span>
              <strong>{user?.plan_name}</strong>
            </div>
            <div>
              <span style={{ color: "var(--color-text-muted)" }}>Member since: </span>
              <strong>{formatDate(user?.created_at)}</strong>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 style={{ margin: "0 0 12px", fontSize: "1.08rem" }}>Privacy &amp; Data Control</h2>
          <p style={{ margin: "0 0 16px", color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            Your projects and client scope documents are strictly private. You may export a copy of all your
            records or permanently delete your account at any time.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
              <Download size={16} /> {exporting ? "Preparing..." : "Export My Data (JSON)"}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={16} /> Delete Account
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Permanently delete your account?"
        description="This immediately deletes your user account, all projects, scope analyses, and customer approval links. This cannot be undone."
        confirmLabel="Delete Account Permanently"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </DashboardLayout>
  );
}
