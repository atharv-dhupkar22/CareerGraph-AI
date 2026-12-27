"""
Adzuna India job search service for CareerGraph AI.

Credentials are read only from backend environment variables:
    ADZUNA_APP_ID
    ADZUNA_APP_KEY

Never expose these credentials in frontend code or commit them to Git.
"""

from __future__ import annotations

import html
import json
import os
import re
import time
from html.parser import HTMLParser
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ADZUNA_SEARCH_URL = "https://api.adzuna.com/v1/api/jobs/in/search/1"
REQUEST_TIMEOUT_SECONDS = 20
CACHE_TTL_SECONDS = 30 * 60
MAX_RESULTS = 50
DESCRIPTION_MAX_LENGTH = 12000

_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}


class _DescriptionParser(HTMLParser):
    """Convert Adzuna HTML snippets into readable text."""

    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self.skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        if tag in {"script", "style"}:
            self.skip_depth += 1
        elif tag in {"p", "br", "div", "li", "ul", "ol", "h1", "h2", "h3"}:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in {"script", "style"} and self.skip_depth:
            self.skip_depth -= 1
        elif tag in {"p", "div", "li", "ul", "ol", "h1", "h2", "h3"}:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if not self.skip_depth and data.strip():
            self.parts.append(data.strip())


def _plain_text(value: str | None) -> str:
    if not value:
        return ""
    parser = _DescriptionParser()
    try:
        parser.feed(value)
        parser.close()
        text = html.unescape(" ".join(parser.parts))
    except Exception:
        text = html.unescape(re.sub(r"<[^>]*>", " ", value))
    text = re.sub(r"[ \t\r\f\v]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def adzuna_is_configured() -> bool:
    """Return True only when both required credentials are configured."""
    return bool(
        os.getenv("ADZUNA_APP_ID", "").strip()
        and os.getenv("ADZUNA_APP_KEY", "").strip()
    )


def _format_salary(job: dict[str, Any]) -> str:
    minimum = job.get("salary_min")
    maximum = job.get("salary_max")
    if minimum is None and maximum is None:
        return "Not disclosed"
    try:
        if minimum is not None and maximum is not None:
            return f"₹{float(minimum):,.0f} – ₹{float(maximum):,.0f} per year"
        amount = minimum if minimum is not None else maximum
        return f"₹{float(amount):,.0f} per year"
    except (TypeError, ValueError):
        return "Not disclosed"


def _normalize_job(raw: dict[str, Any]) -> dict[str, Any] | None:
    title = str(raw.get("title") or "").strip()
    company_data = raw.get("company") or {}
    location_data = raw.get("location") or {}
    company = str(company_data.get("display_name") or "Company not specified").strip()
    location = str(location_data.get("display_name") or "India").strip()
    apply_url = str(raw.get("redirect_url") or "").strip()

    if not title or not apply_url.startswith(("https://", "http://")):
        return None

    category_data = raw.get("category") or {}
    description = _plain_text(str(raw.get("description") or ""))
    contract_time = str(raw.get("contract_time") or "").replace("_", " ").title()
    contract_type = str(raw.get("contract_type") or "").replace("_", " ").title()
    job_type = " · ".join(value for value in (contract_time, contract_type) if value)
    if not job_type:
        job_type = "Not specified"

    return {
        "id": f"adzuna-{raw.get('id') or apply_url}",
        "title": title,
        "company": company,
        "company_logo": None,
        "location": location,
        "work_mode": "Not specified",
        "job_type": job_type,
        "category": str(category_data.get("label") or "Not specified"),
        "salary": _format_salary(raw),
        "publication_date": raw.get("created"),
        "description": description[:DESCRIPTION_MAX_LENGTH],
        "tags": [],
        "apply_url": apply_url,
        "source": "Adzuna",
        "source_url": "https://www.adzuna.in/",
        "semantic_similarity": None,
        "skill_match_percentage": None,
        "overall_match_percentage": None,
        "matching_skills": [],
        "missing_skills": [],
    }


def search_adzuna_jobs(
    search_term: str,
    location: str | None = None,
    limit: int = 20,
) -> list[dict[str, Any]]:
    """
    Search Adzuna's India job index.

    Returns an empty list when credentials are not configured. Raises a
    readable RuntimeError for provider/network/API failures.
    """
    app_id = os.getenv("ADZUNA_APP_ID", "").strip()
    app_key = os.getenv("ADZUNA_APP_KEY", "").strip()
    if not app_id or not app_key:
        return []

    cleaned_search = (search_term or "").strip()
    if len(cleaned_search) < 2:
        raise ValueError("Enter a job title or keyword with at least 2 characters.")
    if not 1 <= limit <= MAX_RESULTS:
        raise ValueError(f"Result limit must be between 1 and {MAX_RESULTS}.")

    cleaned_location = (location or "").strip()
    cache_key = f"{cleaned_search.lower()}::{cleaned_location.lower()}::{limit}"
    cached = _CACHE.get(cache_key)
    if cached and time.monotonic() - cached[0] < CACHE_TTL_SECONDS:
        return json.loads(json.dumps(cached[1]))
    if cached:
        _CACHE.pop(cache_key, None)

    params = {
        "app_id": app_id,
        "app_key": app_key,
        "results_per_page": str(limit),
        "what": cleaned_search,
        "content-type": "application/json",
    }
    if cleaned_location:
        params["where"] = cleaned_location

    request = Request(
        f"{ADZUNA_SEARCH_URL}?{urlencode(params)}",
        headers={
            "Accept": "application/json",
            "User-Agent": "CareerGraphAI/1.0",
        },
        method="GET",
    )

    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            if response.status != 200:
                raise RuntimeError(f"Adzuna returned HTTP status {response.status}.")
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise RuntimeError(
                "Adzuna rejected the API credentials. Check ADZUNA_APP_ID and ADZUNA_APP_KEY in backend/.env."
            ) from exc
        if exc.code == 429:
            raise RuntimeError(
                "Adzuna rate limit reached. Please wait before searching again."
            ) from exc
        raise RuntimeError(f"Adzuna returned HTTP status {exc.code}.") from exc
    except (URLError, TimeoutError) as exc:
        raise RuntimeError(
            "Unable to reach Adzuna. Check your internet connection and try again."
        ) from exc
    except json.JSONDecodeError as exc:
        raise RuntimeError("Adzuna returned an invalid JSON response.") from exc

    raw_results = payload.get("results", []) if isinstance(payload, dict) else []
    if not isinstance(raw_results, list):
        raise RuntimeError("Adzuna returned an unexpected jobs response.")

    jobs = []
    for raw_job in raw_results:
        if isinstance(raw_job, dict):
            normalized = _normalize_job(raw_job)
            if normalized:
                jobs.append(normalized)

    _CACHE[cache_key] = (time.monotonic(), jobs)
    return json.loads(json.dumps(jobs))
