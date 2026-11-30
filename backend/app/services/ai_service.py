import json
import logging
import re
from typing import Any
import requests
from flask import current_app

logger = logging.getLogger(__name__)

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "have", "in", "into", "is", "it", "of", "on", "or", "that", "the", "this",
    "to", "was", "will", "with", "add", "new", "create", "build", "make",
    "please", "client", "wants", "want", "need", "needs", "project", "feature",
}

ADVISORY_NOTICE = (
    "Advisory only: This comparison is generated as a structured planning aid based on "
    "the scope text you provided. It is not a legal conclusion. Review and edit all items "
    "before sharing a proposal with your client."
)


def _normalize_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {w for w in words if len(w) > 2 and w not in STOPWORDS}


def _split_lines(text: str) -> list[str]:
    raw_lines = re.split(r"[\r\n;]+", text)
    cleaned: list[str] = []
    for line in raw_lines:
        item = re.sub(r"^\s*(?:[-*•]+|\d+[.)])\s*", "", line).strip()
        if len(item) >= 3:
            cleaned.append(item)
    return cleaned


def _filter_verified_evidence(evidence_items: list[dict[str, str]], original_scope: str) -> list[dict[str, str]]:
    """Ensure every evidence quote actually appears in original_scope (never invent evidence)."""
    norm_scope = _normalize_ws(original_scope)
    verified: list[dict[str, str]] = []
    for entry in evidence_items:
        if not isinstance(entry, dict):
            continue
        quote = str(entry.get("quote", "")).strip()
        relevance = str(entry.get("relevance", "")).strip()
        if not quote:
            continue
        if _normalize_ws(quote) in norm_scope:
            verified.append({"quote": quote, "relevance": relevance or "Quoted from original project scope."})
    return verified


def _run_demo_analysis(project: dict[str, Any], request_text: str) -> dict[str, Any]:
    """Transparent deterministic demonstration analysis when no AI_API_KEY is configured."""
    original_scope = project.get("original_scope", "")
    project_name = project.get("project_name", "Project")
    currency = project.get("currency", "USD")

    scope_lines = _split_lines(original_scope)
    request_lines = _split_lines(request_text)
    if not request_lines:
        request_lines = [request_text.strip()]

    included_items: list[dict[str, str]] = []
    possibly_additional_items: list[dict[str, str]] = []
    unclear_items: list[dict[str, str]] = []
    evidence: list[dict[str, str]] = []
    seen_quotes: set[str] = set()

    for req_item in request_lines:
        req_tokens = _tokenize(req_item)
        best_line = ""
        best_score = 0.0

        for s_line in scope_lines:
            s_tokens = _tokenize(s_line)
            if not req_tokens or not s_tokens:
                continue
            overlap = len(req_tokens & s_tokens)
            score = overlap / max(1, min(len(req_tokens), len(s_tokens)))
            if score > best_score:
                best_score = score
                best_line = s_line

        # Check for quantity expansion hints like "additional", "extra", "more", "another"
        expansion_hint = bool(re.search(r"\b(additional|extra|more|another|new|integrate|dashboard|gateway|portal)\b", req_item.lower()))

        if best_score >= 0.65 and not expansion_hint:
            included_items.append({
                "item": req_item,
                "notes": f"Matches documented scope item: \"{best_line}\".",
            })
            if best_line and best_line not in seen_quotes:
                seen_quotes.add(best_line)
                evidence.append({
                    "quote": best_line,
                    "relevance": f"Directly references '{req_item}'.",
                })
        elif best_score >= 0.35 or (best_score >= 0.25 and expansion_hint):
            unclear_items.append({
                "item": req_item,
                "reason": (
                    f"Partially overlaps with \"{best_line}\", but quantity, complexity, or boundaries "
                    "are not specified clearly enough to confirm whether it fits within the original estimate."
                ),
            })
            if best_line and best_line not in seen_quotes:
                seen_quotes.add(best_line)
                evidence.append({
                    "quote": best_line,
                    "relevance": f"Closest related clause for '{req_item}', requires clarification.",
                })
        else:
            possibly_additional_items.append({
                "item": req_item,
                "reason": "No direct match found in the documented original project scope.",
                "confidence_note": "Appears outside the provided scope text; confirm no separate verbal agreement exists.",
            })

    if not evidence and scope_lines:
        evidence.append({
            "quote": scope_lines[0],
            "relevance": "Baseline scope reference; new items do not appear in the documented deliverables list.",
        })

    clarification_questions: list[str] = []
    for u in unclear_items:
        clarification_questions.append(
            f"For \"{u['item']}\": should this replace an existing deliverable or be delivered in addition to the original scope?"
        )
    for p in possibly_additional_items[:3]:
        clarification_questions.append(
            f"For \"{p['item']}\": what exact user flows, acceptance criteria, and target launch date does the client expect?"
        )
    if not clarification_questions:
        clarification_questions.append(
            "Are there any specific deadlines or third-party account credentials required before starting?"
        )

    additional_labels = [x["item"] for x in possibly_additional_items]
    unclear_labels = [x["item"] for x in unclear_items]
    work_items = additional_labels + [f"{x} (subject to scope confirmation)" for x in unclear_labels]
    if not work_items:
        work_items = ["Confirm final acceptance criteria for requested refinements within existing scope."]

    timeline_note = (
        "No additional timeline impact identified if items remain within original scope."
        if not possibly_additional_items and not unclear_items
        else "Additional development, QA, and client review cycles will likely extend the current schedule; confirm exact days after reviewing deliverables."
    )

    comparison_result = {
        "mode": "demo",
        "is_demo": True,
        "demo_banner": (
            "Demonstration Output: No AI_API_KEY is configured on the server. "
            "This breakdown was generated locally using deterministic text comparison as a transparent preview."
        ),
        "advisory_notice": ADVISORY_NOTICE,
        "included_items": included_items,
        "possibly_additional_items": possibly_additional_items,
        "unclear_items": unclear_items,
        "evidence": _filter_verified_evidence(evidence, original_scope),
        "impact": {
            "summary": (
                f"Identified {len(possibly_additional_items)} possibly additional item(s), "
                f"{len(unclear_items)} item(s) needing clarification, and "
                f"{len(included_items)} item(s) aligned with the documented scope."
            ),
            "work_and_dependencies": [
                "Review third-party integrations, content readiness, and design dependencies before quoting.",
                "Verify whether existing revision rounds cover any overlapping adjustments.",
            ],
            "timeline_implications": timeline_note,
        },
        "clarification_questions": clarification_questions,
    }

    change_order = {
        "title": f"Change Order Proposal — {project_name}",
        "project_name": project_name,
        "new_requested_work": work_items,
        "reason_for_change": (
            "Client requested functionality and deliverables that appear to extend beyond or require "
            "clarification against the originally agreed project scope."
        ),
        "deliverables": [f"Complete and test: {w}" for w in work_items],
        "estimated_additional_timeline": "To be confirmed after scope review (e.g. +3 to 7 business days)",
        "additional_price": None,
        "currency": currency,
        "assumptions": [
            "Client will provide required content, assets, and third-party credentials prior to work starting.",
            "Timeline adjustments begin upon written approval of this change order.",
        ],
        "exclusions": [
            "Third-party software subscriptions, payment gateway fees, or hosting upgrades.",
            "Additional features not explicitly listed in this change order.",
        ],
        "internal_notes": "",
        "customer_approval_note": "Please review the proposed scope additions and select Approve, Decline, or Request Changes.",
    }

    return {
        "comparison_result": comparison_result,
        "change_order": change_order,
    }


def _build_ai_prompt(project: dict[str, Any], request_text: str) -> list[dict[str, str]]:
    system_prompt = (
        "You are ScopeGuard Lite, an objective project scope comparison assistant for freelancers and agencies. "
        "Compare the ORIGINAL PROJECT SCOPE against the NEW CLIENT REQUEST and output STRICT JSON only (no markdown fences).\n\n"
        "STRICT RULES:\n"
        "1. Never declare a legal conclusion or claim an item is 'definitely' out of scope without clear evidence.\n"
        "2. Use uncertainty ('possibly additional', 'appears outside', 'needs clarification') when documentation is ambiguous.\n"
        "3. Every entry in 'evidence' MUST contain a verbatim substring quote from the ORIGINAL PROJECT SCOPE. Never invent quotes or contract clauses.\n"
        "4. Never invent a fixed price. Always set change_order.additional_price to null so the freelancer sets pricing.\n"
        "5. Keep language professional, neutral, and practical.\n\n"
        "Required JSON schema:\n"
        "{\n"
        '  "included_items": [{"item": "string", "notes": "string"}],\n'
        '  "possibly_additional_items": [{"item": "string", "reason": "string", "confidence_note": "string"}],\n'
        '  "unclear_items": [{"item": "string", "reason": "string"}],\n'
        '  "evidence": [{"quote": "exact substring from original scope", "relevance": "string"}],\n'
        '  "impact": {"summary": "string", "work_and_dependencies": ["string"], "timeline_implications": "string"},\n'
        '  "clarification_questions": ["string"],\n'
        '  "change_order": {\n'
        '    "title": "string",\n'
        '    "new_requested_work": ["string"],\n'
        '    "reason_for_change": "string",\n'
        '    "deliverables": ["string"],\n'
        '    "estimated_additional_timeline": "string",\n'
        '    "additional_price": null,\n'
        '    "assumptions": ["string"],\n'
        '    "exclusions": ["string"]\n'
        "  }\n"
        "}"
    )

    user_prompt = (
        f"PROJECT NAME: {project.get('project_name', '')}\n"
        f"CLIENT NAME: {project.get('client_name', '')}\n"
        f"CURRENCY: {project.get('currency', 'USD')}\n\n"
        f"ORIGINAL PROJECT SCOPE:\n{project.get('original_scope', '')}\n\n"
        f"NEW CLIENT REQUEST:\n{request_text}"
    )

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]


def _validate_ai_json(raw_data: dict[str, Any], project: dict[str, Any]) -> dict[str, Any]:
    original_scope = project.get("original_scope", "")
    project_name = project.get("project_name", "Project")
    currency = project.get("currency", "USD")

    def _norm_items(items: Any, keys: tuple[str, ...]) -> list[dict[str, str]]:
        if not isinstance(items, list):
            return []
        out: list[dict[str, str]] = []
        for entry in items[:25]:
            if isinstance(entry, str) and entry.strip():
                obj = {keys[0]: entry.strip()}
                for k in keys[1:]:
                    obj[k] = ""
                out.append(obj)
            elif isinstance(entry, dict) and str(entry.get(keys[0], "")).strip():
                obj = {k: str(entry.get(k, "")).strip()[:600] for k in keys}
                out.append(obj)
        return out

    included_items = _norm_items(raw_data.get("included_items"), ("item", "notes"))
    possibly_additional_items = _norm_items(
        raw_data.get("possibly_additional_items"), ("item", "reason", "confidence_note")
    )
    unclear_items = _norm_items(raw_data.get("unclear_items"), ("item", "reason"))
    evidence = _filter_verified_evidence(raw_data.get("evidence", []), original_scope)

    impact_raw = raw_data.get("impact") if isinstance(raw_data.get("impact"), dict) else {}
    deps = impact_raw.get("work_and_dependencies")
    if not isinstance(deps, list):
        deps = []
    impact = {
        "summary": str(impact_raw.get("summary", "Scope comparison completed.")).strip()[:800],
        "work_and_dependencies": [str(d).strip()[:400] for d in deps[:15] if str(d).strip()],
        "timeline_implications": str(
            impact_raw.get("timeline_implications", "Review dependencies and adjust timeline accordingly.")
        ).strip()[:600],
    }

    questions_raw = raw_data.get("clarification_questions")
    clarification_questions = (
        [str(q).strip()[:400] for q in questions_raw[:15] if str(q).strip()]
        if isinstance(questions_raw, list)
        else []
    )

    co_raw = raw_data.get("change_order") if isinstance(raw_data.get("change_order"), dict) else {}
    def _str_list(val: Any) -> list[str]:
        return [str(x).strip()[:400] for x in val[:25] if str(x).strip()] if isinstance(val, list) else []

    new_work = _str_list(co_raw.get("new_requested_work")) or [
        item["item"] for item in possibly_additional_items
    ]
    deliverables = _str_list(co_raw.get("deliverables")) or [f"Deliver: {w}" for w in new_work]

    comparison_result = {
        "mode": "live_ai",
        "is_demo": False,
        "demo_banner": "",
        "advisory_notice": ADVISORY_NOTICE,
        "included_items": included_items,
        "possibly_additional_items": possibly_additional_items,
        "unclear_items": unclear_items,
        "evidence": evidence,
        "impact": impact,
        "clarification_questions": clarification_questions,
    }

    change_order = {
        "title": str(co_raw.get("title") or f"Change Order Proposal — {project_name}").strip()[:200],
        "project_name": project_name,
        "new_requested_work": new_work,
        "reason_for_change": str(
            co_raw.get("reason_for_change")
            or "Client requested work that may extend beyond the documented project scope."
        ).strip()[:1500],
        "deliverables": deliverables,
        "estimated_additional_timeline": str(
            co_raw.get("estimated_additional_timeline") or "To be confirmed by freelancer"
        ).strip()[:200],
        "additional_price": None,  # Never invent fixed price
        "currency": currency,
        "assumptions": _str_list(co_raw.get("assumptions")) or [
            "Client provides timely feedback and required assets."
        ],
        "exclusions": _str_list(co_raw.get("exclusions")) or [
            "Third-party subscription fees or unrelated feature requests."
        ],
        "internal_notes": "",
        "customer_approval_note": "Please review the proposed scope additions and respond using the approval options below.",
    }

    return {
        "comparison_result": comparison_result,
        "change_order": change_order,
    }


def analyse_scope_request(project: dict[str, Any], request_text: str) -> dict[str, Any]:
    """Run live OpenAI-compatible analysis when configured, or transparent Demo Mode otherwise."""
    api_key = current_app.config.get("AI_API_KEY", "")
    if not api_key:
        return _run_demo_analysis(project, request_text)

    base_url = current_app.config.get("AI_BASE_URL", "https://api.openai.com/v1")
    model = current_app.config.get("AI_MODEL", "gpt-4o-mini")
    timeout = current_app.config.get("AI_TIMEOUT_SECONDS", 45)

    endpoint = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": _build_ai_prompt(project, request_text),
    }

    try:
        resp = requests.post(endpoint, headers=headers, json=payload, timeout=timeout)
        if resp.status_code >= 400:
            logger.error("AI provider returned HTTP %s.", resp.status_code)
            raise RuntimeError(f"AI provider error (HTTP {resp.status_code}).")
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        # Strip accidental markdown code fences if a provider ignores response_format
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", content.strip(), flags=re.IGNORECASE)
        parsed = json.loads(cleaned)
        if not isinstance(parsed, dict):
            raise ValueError("AI output was not a JSON object.")
        return _validate_ai_json(parsed, project)
    except (requests.RequestException, KeyError, IndexError, ValueError, json.JSONDecodeError) as exc:
        logger.error("Live AI analysis failed (%s).", type(exc).__name__)
        raise RuntimeError("Unable to complete live AI analysis right now. Please try again.") from exc
