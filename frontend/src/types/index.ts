export interface User {
  id: string;
  full_name: string;
  email: string;
  plan: "free" | "founding_pilot" | "solo_pro" | "agency";
  plan_name: string;
  analysis_credits_used: number;
  credits_limit: number;
  credits_remaining: number;
  projects_limit: number;
  created_at: string;
}

export interface Project {
  id: string;
  project_name: string;
  client_name: string;
  client_email: string;
  project_description: string;
  currency: string;
  original_scope: string;
  start_date: string;
  expected_completion_date: string;
  analyses_count?: number;
  created_at: string;
  updated_at: string;
}

export interface IncludedItem {
  item: string;
  notes: string;
}

export interface AdditionalItem {
  item: string;
  reason: string;
  confidence_note: string;
}

export interface UnclearItem {
  item: string;
  reason: string;
}

export interface EvidenceItem {
  quote: string;
  relevance: string;
}

export interface ComparisonImpact {
  summary: string;
  work_and_dependencies: string[];
  timeline_implications: string;
}

export interface ComparisonResult {
  mode: "live_ai" | "demo";
  is_demo: boolean;
  demo_banner: string;
  advisory_notice: string;
  included_items: IncludedItem[];
  possibly_additional_items: AdditionalItem[];
  unclear_items: UnclearItem[];
  evidence: EvidenceItem[];
  impact: ComparisonImpact;
  clarification_questions: string[];
}

export interface ChangeOrder {
  title: string;
  project_name: string;
  new_requested_work: string[];
  reason_for_change: string;
  deliverables: string[];
  estimated_additional_timeline: string;
  additional_price: number | null;
  currency: string;
  assumptions: string[];
  exclusions: string[];
  internal_notes: string;
  customer_approval_note: string;
}

export type AnalysisStatus =
  | "draft"
  | "reviewed"
  | "shared"
  | "approved"
  | "declined"
  | "changes_requested";

export interface Analysis {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  request_text: string;
  comparison_result: ComparisonResult;
  change_order: ChangeOrder;
  status: AnalysisStatus;
  created_at: string;
  updated_at: string;
}

export interface ApprovalRecord {
  id: string;
  analysis_id: string;
  proposal_title: string;
  project_name: string;
  additional_price: number | null;
  currency: string;
  status: "pending" | "approved" | "declined" | "changes_requested" | "revoked" | "expired";
  revoked: boolean;
  customer_comment: string;
  expires_at: string;
  responded_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  resource_id: string;
  details: string;
  created_at: string;
}

export interface UsageInfo {
  plan: string;
  plan_name: string;
  credits_limit: number;
  credits_used: number;
  credits_remaining: number;
  projects_limit: number;
  pilot_checkout_configured: boolean;
  pilot_checkout_url: string | null;
  paddle_configured: boolean;
}

export interface DashboardSummary {
  total_projects: number;
  total_analyses: number;
  additional_requests_identified: number;
  customer_approvals: number;
  pending_approvals: number;
  remaining_free_credits: number;
}

export interface UsageResponse {
  usage: UsageInfo;
  summary: DashboardSummary;
  recent_projects: Project[];
  recent_analyses: Analysis[];
  recent_activity: ActivityLog[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PublicApprovalPayload {
  proposal: {
    freelancer_name: string;
    title: string;
    project_name: string;
    new_requested_work: string[];
    reason_for_change: string;
    deliverables: string[];
    estimated_additional_timeline: string;
    additional_price: number | null;
    currency: string;
    assumptions: string[];
    exclusions: string[];
    customer_approval_note: string;
  };
  approval: {
    status: "pending" | "approved" | "declined" | "changes_requested";
    customer_comment: string;
    expires_at: string;
    responded_at: string | null;
  };
}
