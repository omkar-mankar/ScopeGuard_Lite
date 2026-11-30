import re
from typing import Any
from bson import ObjectId
from bson.errors import InvalidId

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ALLOWED_CURRENCIES = {"USD", "GBP", "AUD", "CAD", "EUR", "INR"}
ALLOWED_APPROVAL_ACTIONS = {"approved", "declined", "changes_requested"}
ALLOWED_ANALYSIS_STATUSES = {"draft", "reviewed", "shared", "approved", "declined", "changes_requested"}


def parse_object_id(value: str) -> ObjectId | None:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        return None


def clean_str(value: Any, max_length: int = 2000) -> str:
    if not isinstance(value, str):
        return ""
    return value.strip()[:max_length]


def clean_str_list(value: Any, max_items: int = 30, max_item_len: int = 500) -> list[str]:
    if not isinstance(value, list):
        return []
    cleaned: list[str] = []
    for item in value[:max_items]:
        if isinstance(item, str):
            text = item.strip()[:max_item_len]
            if text:
                cleaned.append(text)
    return cleaned


def validate_registration(data: dict[str, Any]) -> tuple[dict[str, str] | None, str | None]:
    full_name = clean_str(data.get("full_name"), 120)
    email = clean_str(data.get("email"), 254).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""
    confirm_password = data.get("confirm_password") if isinstance(data.get("confirm_password"), str) else ""

    if len(full_name) < 2:
        return None, "Full name must be at least 2 characters."
    if not EMAIL_RE.match(email):
        return None, "Please enter a valid email address."
    if len(password) < 8:
        return None, "Password must be at least 8 characters long."
    if password != confirm_password:
        return None, "Passwords do not match."

    return {
        "full_name": full_name,
        "email": email,
        "password": password,
    }, None


def validate_project_payload(data: dict[str, Any], partial: bool = False) -> tuple[dict[str, Any] | None, str | None]:
    result: dict[str, Any] = {}

    if not partial or "project_name" in data:
        project_name = clean_str(data.get("project_name"), 160)
        if len(project_name) < 2:
            return None, "Project name must be at least 2 characters."
        result["project_name"] = project_name

    if not partial or "client_name" in data:
        client_name = clean_str(data.get("client_name"), 140)
        if len(client_name) < 2:
            return None, "Client name must be at least 2 characters."
        result["client_name"] = client_name

    if "client_email" in data:
        client_email = clean_str(data.get("client_email"), 254).lower()
        if client_email and not EMAIL_RE.match(client_email):
            return None, "Client email must be a valid email address."
        result["client_email"] = client_email
    elif not partial:
        result["client_email"] = ""

    if "project_description" in data:
        result["project_description"] = clean_str(data.get("project_description"), 3000)
    elif not partial:
        result["project_description"] = ""

    if not partial or "currency" in data:
        currency = clean_str(data.get("currency", "USD"), 10).upper() or "USD"
        if currency not in ALLOWED_CURRENCIES:
            return None, f"Currency must be one of: {', '.join(sorted(ALLOWED_CURRENCIES))}."
        result["currency"] = currency

    if not partial or "original_scope" in data:
        original_scope = clean_str(data.get("original_scope"), 12000)
        if len(original_scope) < 10:
            return None, "Original project scope must be at least 10 characters."
        result["original_scope"] = original_scope

    if "start_date" in data:
        result["start_date"] = clean_str(data.get("start_date"), 32)
    elif not partial:
        result["start_date"] = ""

    if "expected_completion_date" in data:
        result["expected_completion_date"] = clean_str(data.get("expected_completion_date"), 32)
    elif not partial:
        result["expected_completion_date"] = ""

    return result, None


def validate_change_order_payload(data: dict[str, Any], existing: dict[str, Any]) -> tuple[dict[str, Any] | None, str | None]:
    updated = dict(existing)

    if "title" in data:
        title = clean_str(data.get("title"), 200)
        if len(title) < 2:
            return None, "Change order title must be at least 2 characters."
        updated["title"] = title

    if "project_name" in data:
        updated["project_name"] = clean_str(data.get("project_name"), 160) or updated.get("project_name", "")

    if "new_requested_work" in data:
        updated["new_requested_work"] = clean_str_list(data.get("new_requested_work"), 30, 500)

    if "reason_for_change" in data:
        updated["reason_for_change"] = clean_str(data.get("reason_for_change"), 2000)

    if "deliverables" in data:
        updated["deliverables"] = clean_str_list(data.get("deliverables"), 30, 500)

    if "estimated_additional_timeline" in data:
        updated["estimated_additional_timeline"] = clean_str(data.get("estimated_additional_timeline"), 200)

    if "additional_price" in data:
        raw_price = data.get("additional_price")
        if raw_price is None or raw_price == "":
            updated["additional_price"] = None
        else:
            try:
                price_val = round(float(raw_price), 2)
                if price_val < 0:
                    return None, "Proposed additional price cannot be negative."
                updated["additional_price"] = price_val
            except (TypeError, ValueError):
                return None, "Proposed additional price must be a valid number."

    if "currency" in data:
        currency = clean_str(data.get("currency"), 10).upper()
        if currency not in ALLOWED_CURRENCIES:
            return None, f"Currency must be one of: {', '.join(sorted(ALLOWED_CURRENCIES))}."
        updated["currency"] = currency

    if "assumptions" in data:
        updated["assumptions"] = clean_str_list(data.get("assumptions"), 25, 400)

    if "exclusions" in data:
        updated["exclusions"] = clean_str_list(data.get("exclusions"), 25, 400)

    if "internal_notes" in data:
        updated["internal_notes"] = clean_str(data.get("internal_notes"), 2000)

    if "customer_approval_note" in data:
        updated["customer_approval_note"] = clean_str(data.get("customer_approval_note"), 1000)

    return updated, None
