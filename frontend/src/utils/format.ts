export function formatCurrency(amount: number | null | undefined, currency = "USD"): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "To be confirmed";
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatStatusLabel(status: string): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "reviewed":
      return "Reviewed";
    case "shared":
      return "Shared with Client";
    case "approved":
      return "Approved";
    case "declined":
      return "Declined";
    case "changes_requested":
      return "Changes Requested";
    case "pending":
      return "Pending Response";
    case "revoked":
      return "Revoked";
    case "expired":
      return "Expired";
    default:
      return status;
  }
}

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "approved":
      return "badge badge-green";
    case "shared":
    case "reviewed":
      return "badge badge-blue";
    case "changes_requested":
    case "pending":
      return "badge badge-orange";
    case "declined":
    case "revoked":
    case "expired":
      return "badge badge-red";
    default:
      return "badge badge-neutral";
  }
}

export function formatActivityAction(action: string): string {
  const labels: Record<string, string> = {
    account_registered: "Account created",
    user_logged_in: "Signed in",
    password_reset_requested: "Password reset requested",
    password_reset_completed: "Password updated",
    project_created: "Created project",
    project_updated: "Updated project",
    project_deleted: "Deleted project",
    analysis_created: "Ran scope analysis",
    change_order_updated: "Edited change order",
    analysis_deleted: "Deleted analysis",
    approval_link_created: "Created client approval link",
    approval_link_revoked: "Revoked approval link",
    customer_approved: "Client approved proposal",
    customer_declined: "Client declined proposal",
    customer_changes_requested: "Client requested changes",
    plan_upgraded: "Plan upgraded",
  };
  return labels[action] || action.replace(/_/g, " ");
}
