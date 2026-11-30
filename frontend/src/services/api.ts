import {
  Analysis,
  ApprovalRecord,
  ChangeOrder,
  Pagination,
  Project,
  PublicApprovalPayload,
  UsageResponse,
  User,
} from "../types";

const rawBase = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/$/, "");
const API_BASE = rawBase;

function getCookie(name: string): string {
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return "";
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCookie("sg_csrf");
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.", 0);
  }

  const contentType = response.headers.get("Content-Type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${response.status}.`,
      response.status,
      data.code
    );
  }

  return data as T;
}

export const api = {
  health: () =>
    request<{ status: string; database: string; ai_mode: "live_ai" | "demo" }>("/api/health"),

  // Auth
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => request<{ user: User }>("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request<{ user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),

  me: () => request<{ user: User }>("/api/auth/me"),

  forgotPassword: (email: string) =>
    request<{ message: string; dev_reset_token?: string; dev_reset_url?: string }>(
      "/api/auth/forgot-password",
      { method: "POST", body: JSON.stringify({ email }) }
    ),

  resetPassword: (payload: { token: string; password: string; confirm_password: string }) =>
    request<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  exportData: () => request<Record<string, unknown>>("/api/auth/export"),

  deleteAccount: () => request<{ message: string }>("/api/auth/account", { method: "DELETE" }),

  // Usage & Dashboard
  getUsage: () => request<UsageResponse>("/api/usage"),

  // Projects
  listProjects: (params: { search?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();
    return request<{ projects: Project[]; pagination: Pagination }>(
      `/api/projects${query ? `?${query}` : ""}`
    );
  },

  createProject: (payload: {
    project_name: string;
    client_name: string;
    client_email?: string;
    project_description?: string;
    currency: string;
    original_scope: string;
    start_date?: string;
    expected_completion_date?: string;
  }) => request<{ project: Project }>("/api/projects", { method: "POST", body: JSON.stringify(payload) }),

  getProject: (id: string) => request<{ project: Project }>(`/api/projects/${id}`),

  updateProject: (id: string, payload: Partial<Project>) =>
    request<{ project: Project }>(`/api/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteProject: (id: string) =>
    request<{ message: string }>(`/api/projects/${id}`, { method: "DELETE" }),

  // Analyses
  analyseRequest: (projectId: string, request_text: string) =>
    request<{ analysis: Analysis; credits_remaining: number; credits_used: number }>(
      `/api/projects/${projectId}/analyse`,
      { method: "POST", body: JSON.stringify({ request_text }) }
    ),

  listAnalyses: (params: { project_id?: string; status?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.project_id) qs.set("project_id", params.project_id);
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();
    return request<{ analyses: Analysis[]; pagination: Pagination }>(
      `/api/analyses${query ? `?${query}` : ""}`
    );
  },

  getAnalysis: (id: string) => request<{ analysis: Analysis }>(`/api/analyses/${id}`),

  updateAnalysis: (id: string, payload: { change_order?: Partial<ChangeOrder>; status?: string }) =>
    request<{ analysis: Analysis }>(`/api/analyses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteAnalysis: (id: string) =>
    request<{ message: string }>(`/api/analyses/${id}`, { method: "DELETE" }),

  // Approvals
  shareAnalysis: (id: string, expires_in_days = 14) =>
    request<{ approval: ApprovalRecord; token: string; approval_url: string }>(
      `/api/analyses/${id}/share`,
      { method: "POST", body: JSON.stringify({ expires_in_days }) }
    ),

  listApprovals: () => request<{ approvals: ApprovalRecord[] }>("/api/approvals"),

  revokeApproval: (approvalId: string) =>
    request<{ message: string }>(`/api/approvals/${approvalId}/revoke`, { method: "POST" }),

  getPublicApproval: (token: string) =>
    request<PublicApprovalPayload>(`/api/public/approval/${encodeURIComponent(token)}`),

  respondPublicApproval: (
    token: string,
    payload: { action: "approved" | "declined" | "changes_requested"; customer_comment: string }
  ) =>
    request<{ message: string; approval: PublicApprovalPayload["approval"] }>(
      `/api/public/approval/${encodeURIComponent(token)}/respond`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
};
