import React, { useEffect, useState } from "react";
import { Modal } from "./Modal";
import { Project } from "../types";

const CURRENCIES = ["USD", "GBP", "AUD", "CAD", "EUR", "INR"];

export interface ProjectFormValues {
  project_name: string;
  client_name: string;
  client_email: string;
  project_description: string;
  currency: string;
  original_scope: string;
  start_date: string;
  expected_completion_date: string;
}

interface ProjectFormModalProps {
  open: boolean;
  initial?: Project | null;
  loading?: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => Promise<void>;
}

const DEFAULT_SCOPE_EXAMPLE = `1. Five website pages (Home, About, Services, Blog, Contact)
2. Responsive design for mobile and desktop
3. Contact form with email notification
4. Basic on-page SEO setup
5. Two revision rounds`;

export function ProjectFormModal({
  open,
  initial,
  loading = false,
  error = "",
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const [values, setValues] = useState<ProjectFormValues>({
    project_name: "",
    client_name: "",
    client_email: "",
    project_description: "",
    currency: "USD",
    original_scope: "",
    start_date: "",
    expected_completion_date: "",
  });

  useEffect(() => {
    if (initial) {
      setValues({
        project_name: initial.project_name,
        client_name: initial.client_name,
        client_email: initial.client_email || "",
        project_description: initial.project_description || "",
        currency: initial.currency || "USD",
        original_scope: initial.original_scope,
        start_date: initial.start_date || "",
        expected_completion_date: initial.expected_completion_date || "",
      });
    } else {
      setValues({
        project_name: "",
        client_name: "",
        client_email: "",
        project_description: "",
        currency: "USD",
        original_scope: "",
        start_date: "",
        expected_completion_date: "",
      });
    }
  }, [initial, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(values);
  };

  return (
    <Modal
      open={open}
      title={initial ? "Edit Project" : "Create New Project"}
      onClose={onClose}
      maxWidth={640}
    >
      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 14 }}>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="pf-name">Project name *</label>
            <input
              id="pf-name"
              className="form-input"
              required
              value={values.project_name}
              onChange={(e) => setValues({ ...values, project_name: e.target.value })}
              placeholder="Company Website Redesign"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pf-client">Client name *</label>
            <input
              id="pf-client"
              className="form-input"
              required
              value={values.client_name}
              onChange={(e) => setValues({ ...values, client_name: e.target.value })}
              placeholder="Acme Studio"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="pf-email">Client email (optional)</label>
            <input
              id="pf-email"
              type="email"
              className="form-input"
              value={values.client_email}
              onChange={(e) => setValues({ ...values, client_email: e.target.value })}
              placeholder="client@acme.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pf-currency">Project currency *</label>
            <select
              id="pf-currency"
              className="form-select"
              value={values.currency}
              onChange={(e) => setValues({ ...values, currency: e.target.value })}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="pf-start">Start date (optional)</label>
            <input
              id="pf-start"
              type="date"
              className="form-input"
              value={values.start_date}
              onChange={(e) => setValues({ ...values, start_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pf-end">Expected completion (optional)</label>
            <input
              id="pf-end"
              type="date"
              className="form-input"
              value={values.expected_completion_date}
              onChange={(e) => setValues({ ...values, expected_completion_date: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="pf-desc">Project description (optional)</label>
          <input
            id="pf-desc"
            className="form-input"
            value={values.project_description}
            onChange={(e) => setValues({ ...values, project_description: e.target.value })}
            placeholder="Brief context about the engagement"
          />
        </div>

        <div className="form-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <label className="form-label" htmlFor="pf-scope">Original agreed project scope *</label>
            {!initial && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ minHeight: 28, padding: "2px 8px", fontSize: "0.78rem" }}
                onClick={() => setValues({ ...values, original_scope: DEFAULT_SCOPE_EXAMPLE })}
              >
                Use sample scope
              </button>
            )}
          </div>
          <textarea
            id="pf-scope"
            className="form-textarea"
            style={{ minHeight: 140 }}
            required
            minLength={10}
            value={values.original_scope}
            onChange={(e) => setValues({ ...values, original_scope: e.target.value })}
            placeholder={DEFAULT_SCOPE_EXAMPLE}
          />
          <span className="form-hint">
            List agreed deliverables, page counts, integrations, and revision rounds.
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Saving..." : initial ? "Save Project" : "Create Project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
