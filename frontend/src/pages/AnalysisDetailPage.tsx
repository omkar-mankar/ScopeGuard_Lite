import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Quote,
  Save,
  Printer,
  Copy,
  Share2,
  Eye,
  Edit3,
  Info,
} from "lucide-react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import { Modal } from "../components/Modal";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../services/api";
import { Analysis, ChangeOrder } from "../types";
import { formatCurrency, formatStatusLabel, getStatusBadgeClass } from "../utils/format";
import { buildProposalPlainText } from "../utils/proposalText";

const CURRENCIES = ["USD", "GBP", "AUD", "CAD", "EUR", "INR"];

function linesToArray(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AnalysisDetailPage() {
  const { id = "" } = useParams();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [draft, setDraft] = useState<ChangeOrder | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [workText, setWorkText] = useState("");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [assumptionsText, setAssumptionsText] = useState("");
  const [exclusionsText, setExclusionsText] = useState("");

  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const { showToast } = useToast();

  const hydrateDraft = (item: Analysis) => {
    const co = item.change_order;
    setDraft(co);
    setPriceInput(co.additional_price !== null && co.additional_price !== undefined ? String(co.additional_price) : "");
    setWorkText((co.new_requested_work || []).join("\n"));
    setDeliverablesText((co.deliverables || []).join("\n"));
    setAssumptionsText((co.assumptions || []).join("\n"));
    setExclusionsText((co.exclusions || []).join("\n"));
  };

  const loadAnalysis = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getAnalysis(id);
      setAnalysis(res.analysis);
      hydrateDraft(res.analysis);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load analysis.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  const buildCurrentChangeOrder = (): ChangeOrder | null => {
    if (!draft) return null;
    const trimmedPrice = priceInput.trim();
    const parsedPrice = trimmedPrice === "" ? null : Number(trimmedPrice);
    return {
      ...draft,
      new_requested_work: linesToArray(workText),
      deliverables: linesToArray(deliverablesText),
      assumptions: linesToArray(assumptionsText),
      exclusions: linesToArray(exclusionsText),
      additional_price: parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
    };
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const co = buildCurrentChangeOrder();
    if (!co) return;
    if (priceInput.trim() !== "" && (Number.isNaN(Number(priceInput)) || Number(priceInput) < 0)) {
      showToast("Proposed price must be a non-negative number.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateAnalysis(id, { change_order: co });
      setAnalysis(res.analysis);
      hydrateDraft(res.analysis);
      showToast("Change order saved.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not save changes.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyText = async () => {
    const co = buildCurrentChangeOrder();
    if (!co) return;
    try {
      await navigator.clipboard.writeText(buildProposalPlainText(co));
      showToast("Proposal text copied to clipboard.", "success");
    } catch {
      showToast("Could not access clipboard. Switch to Preview to copy manually.", "error");
    }
  };

  const handleShareWithClient = async () => {
    const co = buildCurrentChangeOrder();
    if (!co) return;
    setSharing(true);
    try {
      // Save latest edits before generating link
      await api.updateAnalysis(id, { change_order: co });
      const res = await api.shareAnalysis(id, 14);
      const localUrl = `${window.location.origin}/approval/${res.token}`;
      setShareUrl(localUrl);
      setShareModalOpen(true);
      await loadAnalysis();
      showToast("Secure client approval link generated.", "success");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Failed to generate approval link.", "error");
    } finally {
      setSharing(false);
    }
  };

  const comp = analysis?.comparison_result;
  const livePreviewCo = buildCurrentChangeOrder();

  return (
    <DashboardLayout
      title={analysis?.change_order.title || "Scope Analysis & Change Order"}
      actions={
        analysis && (
          <span className={getStatusBadgeClass(analysis.status)}>{formatStatusLabel(analysis.status)}</span>
        )
      }
    >
      <div className="no-print" style={{ marginBottom: 14, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <Link to="/dashboard/analyses" className="btn btn-ghost btn-sm" style={{ paddingLeft: 6 }}>
          <ArrowLeft size={16} /> Back to Change Requests
        </Link>
        {analysis && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewMode((v) => !v)}
            >
              {previewMode ? <Edit3 size={15} /> : <Eye size={15} />}
              {previewMode ? "Edit Mode" : "Preview"}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyText}>
              <Copy size={15} /> Copy Text
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setPreviewMode(true);
                window.setTimeout(() => window.print(), 100);
              }}
            >
              <Printer size={15} /> Print / PDF
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleShareWithClient}
              disabled={sharing}
            >
              <Share2 size={15} /> {sharing ? "Generating..." : "Share with Client"}
            </button>
          </div>
        )}
      </div>

      {loading && <LoadingSpinner label="Loading scope analysis..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={loadAnalysis} />}

      {!loading && analysis && comp && draft && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Demo Banner & Advisory Notice */}
          {comp.is_demo && (
            <div className="alert alert-warning no-print">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Demonstration Output:</strong> {comp.demo_banner}
              </div>
            </div>
          )}

          <div className="alert alert-info no-print">
            <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{comp.advisory_notice}</span>
          </div>

          {/* Comparison Breakdown (hidden in print mode to keep PDF clean for client) */}
          {!previewMode && (
            <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="card">
                <h2 style={{ margin: "0 0 8px", fontSize: "1.08rem" }}>Client Request Submitted</h2>
                <p style={{ margin: "0 0 10px", whiteSpace: "pre-wrap", color: "var(--color-charcoal)", fontSize: "0.94rem" }}>
                  {analysis.request_text}
                </p>
                <div style={{ fontSize: "0.86rem", color: "var(--color-text-secondary)" }}>
                  <strong>Summary:</strong> {comp.impact?.summary}
                </div>
              </div>

              <div className="grid-3">
                {/* Included */}
                <div className="card">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <CheckCircle2 size={18} color="var(--color-success)" />
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>Included Items ({comp.included_items.length})</h3>
                  </div>
                  {comp.included_items.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
                      No items matched the original scope directly.
                    </p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem" }}>
                      {comp.included_items.map((item, i) => (
                        <li key={i}>
                          <strong>{item.item}</strong>
                          {item.notes && <div style={{ color: "var(--color-text-secondary)" }}>{item.notes}</div>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Possibly Additional */}
                <div className="card">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <AlertTriangle size={18} color="var(--color-warning)" />
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>
                      Possibly Additional ({comp.possibly_additional_items.length})
                    </h3>
                  </div>
                  {comp.possibly_additional_items.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
                      No clearly additional items identified.
                    </p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem" }}>
                      {comp.possibly_additional_items.map((item, i) => (
                        <li key={i}>
                          <strong>{item.item}</strong>
                          {item.reason && <div style={{ color: "var(--color-text-secondary)" }}>{item.reason}</div>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Unclear */}
                <div className="card">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <HelpCircle size={18} color="var(--color-primary)" />
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>Unclear Items ({comp.unclear_items.length})</h3>
                  </div>
                  {comp.unclear_items.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
                      No ambiguous items flagged.
                    </p>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem" }}>
                      {comp.unclear_items.map((item, i) => (
                        <li key={i}>
                          <strong>{item.item}</strong>
                          {item.reason && <div style={{ color: "var(--color-text-secondary)" }}>{item.reason}</div>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="grid-2">
                {/* Original Scope Evidence */}
                <div className="card">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <Quote size={18} color="var(--color-navy)" />
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>Original Scope Evidence</h3>
                  </div>
                  {comp.evidence.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>
                      No direct line matches found in original scope text.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {comp.evidence.map((ev, i) => (
                        <blockquote
                          key={i}
                          style={{
                            margin: 0,
                            padding: "8px 12px",
                            borderLeft: "3px solid var(--color-primary)",
                            background: "var(--color-bg)",
                            borderRadius: "0 6px 6px 0",
                            fontSize: "0.88rem",
                          }}
                        >
                          <div>&ldquo;{ev.quote}&rdquo;</div>
                          <div style={{ color: "var(--color-text-muted)", fontSize: "0.8rem", marginTop: 4 }}>
                            {ev.relevance}
                          </div>
                        </blockquote>
                      ))}
                    </div>
                  )}
                </div>

                {/* Impact & Clarification Questions */}
                <div className="card">
                  <h3 style={{ margin: "0 0 10px", fontSize: "1rem" }}>Impact &amp; Clarification Questions</h3>
                  <p style={{ margin: "0 0 10px", fontSize: "0.88rem", color: "var(--color-text-secondary)" }}>
                    <strong>Timeline impact:</strong> {comp.impact.timeline_implications}
                  </p>
                  {comp.impact.work_and_dependencies.length > 0 && (
                    <ul style={{ margin: "0 0 12px", paddingLeft: 18, fontSize: "0.86rem", color: "var(--color-text-secondary)" }}>
                      {comp.impact.work_and_dependencies.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  )}
                  <div style={{ fontSize: "0.84rem", fontWeight: 700, marginBottom: 6 }}>
                    Suggested Clarification Questions:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: "0.88rem" }}>
                    {comp.clarification_questions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Change Order Editor OR Printable Preview */}
          {previewMode && livePreviewCo ? (
            <div className="card print-only-proposal" style={{ padding: 32, maxWidth: 820, margin: "0 auto", width: "100%" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, borderBottom: "1px solid var(--color-border)", paddingBottom: 16, marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: "0.8rem", textTransform: "uppercase", color: "var(--color-text-muted)", fontWeight: 700 }}>
                    Change Order Proposal
                  </div>
                  <h2 style={{ margin: "4px 0", fontSize: "1.45rem", color: "var(--color-navy)" }}>
                    {livePreviewCo.title}
                  </h2>
                  <div style={{ color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
                    Project: <strong>{livePreviewCo.project_name}</strong>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Proposed Additional Fee</div>
                  <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--color-primary)" }}>
                    {formatCurrency(livePreviewCo.additional_price, livePreviewCo.currency)}
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Reason for Change</h3>
                <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>{livePreviewCo.reason_for_change}</p>
              </div>

              <div style={{ marginBottom: 18 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>New Requested Work</h3>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {livePreviewCo.new_requested_work.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>

              <div style={{ marginBottom: 18 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Deliverables</h3>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {livePreviewCo.deliverables.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>

              <div style={{ marginBottom: 18 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Estimated Additional Timeline</h3>
                <p style={{ margin: 0 }}>{livePreviewCo.estimated_additional_timeline}</p>
              </div>

              <div className="grid-2" style={{ marginBottom: 18 }}>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Assumptions</h3>
                  <ul style={{ margin: 0, paddingLeft: 20, fontSize: "0.92rem" }}>
                    {livePreviewCo.assumptions.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Exclusions</h3>
                  <ul style={{ margin: 0, paddingLeft: 20, fontSize: "0.92rem" }}>
                    {livePreviewCo.exclusions.map((ex, i) => <li key={i}>{ex}</li>)}
                  </ul>
                </div>
              </div>

              <div style={{ background: "var(--color-bg)", padding: 14, borderRadius: 8, border: "1px solid var(--color-border)", fontSize: "0.88rem" }}>
                <strong>Customer Approval:</strong> {livePreviewCo.customer_approval_note}
              </div>
            </div>
          ) : (
            <form className="card no-print" onSubmit={handleSave}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Change Order Editor</h2>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="co-title">Proposal title</label>
                <input
                  id="co-title"
                  className="form-input"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="co-price">Proposed additional price (optional)</label>
                  <input
                    id="co-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder="e.g. 1250"
                  />
                  <span className="form-hint">You always decide and enter your own price.</span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="co-currency">Currency</label>
                  <select
                    id="co-currency"
                    className="form-select"
                    value={draft.currency}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="co-timeline">Estimated additional timeline</label>
                <input
                  id="co-timeline"
                  className="form-input"
                  value={draft.estimated_additional_timeline}
                  onChange={(e) => setDraft({ ...draft, estimated_additional_timeline: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="co-reason">Reason for change</label>
                <textarea
                  id="co-reason"
                  className="form-textarea"
                  value={draft.reason_for_change}
                  onChange={(e) => setDraft({ ...draft, reason_for_change: e.target.value })}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="co-work">Additional work items (one per line)</label>
                  <textarea
                    id="co-work"
                    className="form-textarea"
                    value={workText}
                    onChange={(e) => setWorkText(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="co-deliv">Deliverables (one per line)</label>
                  <textarea
                    id="co-deliv"
                    className="form-textarea"
                    value={deliverablesText}
                    onChange={(e) => setDeliverablesText(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="co-assump">Assumptions (one per line)</label>
                  <textarea
                    id="co-assump"
                    className="form-textarea"
                    value={assumptionsText}
                    onChange={(e) => setAssumptionsText(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="co-excl">Exclusions (one per line)</label>
                  <textarea
                    id="co-excl"
                    className="form-textarea"
                    value={exclusionsText}
                    onChange={(e) => setExclusionsText(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="co-notes">Private internal notes (never shared with client)</label>
                <textarea
                  id="co-notes"
                  className="form-textarea"
                  style={{ minHeight: 80 }}
                  value={draft.internal_notes || ""}
                  onChange={(e) => setDraft({ ...draft, internal_notes: e.target.value })}
                  placeholder="Optional margin calculations or internal reminders..."
                />
              </div>
            </form>
          )}
        </div>
      )}

      <Modal open={shareModalOpen} title="Client Approval Link Ready" onClose={() => setShareModalOpen(false)}>
        <p style={{ marginTop: 0, color: "var(--color-text-secondary)", fontSize: "0.92rem" }}>
          Share this private link with your client. No login is required, and your original private agreement
          and internal notes remain hidden.
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input className="form-input" readOnly value={shareUrl} onClick={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await navigator.clipboard.writeText(shareUrl);
              showToast("Approval link copied!", "success");
            }}
          >
            <Copy size={16} /> Copy
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <a href={shareUrl} target="_blank" rel="noreferrer" style={{ color: "var(--color-primary)", fontWeight: 600, fontSize: "0.9rem" }}>
            Open Approval Page in New Tab →
          </a>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShareModalOpen(false)}>
            Done
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
