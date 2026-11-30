import test from "node:test";
import assert from "node:assert/strict";
import { buildProposalPlainText } from "./proposalText.ts";
import { formatCurrency, formatStatusLabel } from "./format.ts";

test("buildProposalPlainText formats change order details", () => {
  const output = buildProposalPlainText({
    title: "Phase 2 Expansion",
    project_name: "Client Portal",
    new_requested_work: ["Stripe Checkout", "Customer Dashboard"],
    reason_for_change: "Requested after kickoff.",
    deliverables: ["Working payment flow"],
    estimated_additional_timeline: "+5 business days",
    additional_price: 950,
    currency: "USD",
    assumptions: ["API keys provided"],
    exclusions: ["Transaction fees"],
    internal_notes: "SECRET NOTE SHOULD NOT APPEAR",
    customer_approval_note: "Please approve.",
  });

  assert.match(output, /Phase 2 Expansion/);
  assert.match(output, /Stripe Checkout/);
  assert.match(output, /\$950/);
  assert.doesNotMatch(output, /SECRET NOTE SHOULD NOT APPEAR/);
});

test("formatCurrency and formatStatusLabel handle null and statuses", () => {
  assert.equal(formatCurrency(null, "USD"), "To be confirmed");
  assert.equal(formatCurrency(1200, "USD"), "$1,200");
  assert.equal(formatStatusLabel("changes_requested"), "Changes Requested");
});
