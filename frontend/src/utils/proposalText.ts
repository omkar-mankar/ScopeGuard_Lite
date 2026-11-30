import type { ChangeOrder } from "../types/index.ts";
import { formatCurrency } from "./format.ts";

export function buildProposalPlainText(co: ChangeOrder): string {
  const lines: string[] = [
    co.title || "Change Order Proposal",
    `Project: ${co.project_name}`,
    "",
    "REASON FOR CHANGE:",
    co.reason_for_change || "Additional requested scope outside original agreement.",
    "",
    "NEW REQUESTED WORK:",
    ...(co.new_requested_work.length ? co.new_requested_work.map((item) => `- ${item}`) : ["- None listed"]),
    "",
    "DELIVERABLES:",
    ...(co.deliverables.length ? co.deliverables.map((item) => `- ${item}`) : ["- None listed"]),
    "",
    `ESTIMATED ADDITIONAL TIMELINE: ${co.estimated_additional_timeline || "To be confirmed"}`,
    `PROPOSED ADDITIONAL PRICE: ${formatCurrency(co.additional_price, co.currency)}`,
    "",
    "ASSUMPTIONS:",
    ...(co.assumptions.length ? co.assumptions.map((item) => `- ${item}`) : ["- Standard business terms apply."]),
    "",
    "EXCLUSIONS:",
    ...(co.exclusions.length ? co.exclusions.map((item) => `- ${item}`) : ["- Unlisted features or third-party fees."]),
  ];

  if (co.customer_approval_note) {
    lines.push("", "NEXT STEP:", co.customer_approval_note);
  }

  return lines.join("\n");
}
