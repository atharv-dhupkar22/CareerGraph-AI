"""
CareerGraph AI job discovery service.

Fetches remote listings from Remotive and reuses the existing matching
engine when resume text is provided. Remotive requires attribution and
links to its original listings. Its public API advises no more than
approximately four requests per day; results are cached for six hours.
"""

from __future__ import annotations

import html
import json
import re
import time
from html.parser import HTMLParser
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs"
CACHE_TTL_SECONDS = 6 * 60 * 60
REQUEST_TIMEOUT_SECONDS = 20
MAX_RESULTS = 50
DESCRIPTION_MAX_LENGTH = 12000

_SEARCH_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}


class _HTMLTextExtractor(HTMLParser):
    """Extract readable text while ignoring script and style contents."""

    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self.ignored_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        if tag in {"script", "style"}:
            self.ignored_depth += 1
        elif tag in {"p", "br", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4"}:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in {"script", "style"} and self.ignored_depth:
            self.ignored_depth -= 1
        elif tag in {"p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4"}:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if not self.ignored_depth and data.strip():
            self.parts.append(data.strip())

    def get_text(self) -> str:
        value = html.unescape(" ".join(self.parts))
        value = re.sub(r"[ \t\r\f\v]+", " ", value)
        value = re.sub(r" *\n *", "\n", value)
        return re.sub(r"\n{3,}", "\n\n", value).strip()


def _html_to_text(value: str | None) -> str:
    if not value:
        return ""
    parser = _HTMLTextExtractor()
    try:
        parser.feed(value)
        parser.close()
        return parser.get_text()
    except Exception:
        plain = re.sub(r"<[^>]*>", " ", value)
        return re.sub(r"\s+", " ", html.unescape(plain)).strip()


def _get_cached_payload(key: str) -> dict[str, Any] | None:
    cached = _SEARCH_CACHE.get(key)
    if cached is None:
        return None
    saved_at, payload = cached
    if time.monotonic() - saved_at >= CACHE_TTL_SECONDS:
        _SEARCH_CACHE.pop(key, None)
        return None
    return json.loads(json.dumps(payload))


def _fetch_remotive_jobs(search_term: str, limit: int) -> list[dict[str, Any]]:
    query = urlencode({"search": search_term, "limit": limit})
    request = Request(
        f"{REMOTIVE_API_URL}?{query}",
        headers={
            "Accept": "application/json",
            "User-Agent": "CareerGraphAI/1.0",
        },
        method="GET",
    )

    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            if response.status != 200:
                raise RuntimeError(
                    f"Remotive returned HTTP status {response.status}."
                )
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise RuntimeError(f"Remotive returned HTTP status {exc.code}.") from exc
    except (URLError, TimeoutError) as exc:
        raise RuntimeError(
            "Unable to reach Remotive. Check your internet connection and try again."
        ) from exc
    except json.JSONDecodeError as exc:
        raise RuntimeError("Remotive returned an invalid JSON response.") from exc

    jobs = payload.get("jobs", []) if isinstance(payload, dict) else []
    if not isinstance(jobs, list):
        raise RuntimeError("Remotive returned an unexpected jobs response.")
    return [job for job in jobs if isinstance(job, dict)]


def _location_matches(job_location: str, requested_location: str) -> bool:
    requested = requested_location.strip().lower()
    available = (job_location or "").strip().lower()

    if not requested:
        return True
    if not available:
        return False
    if any(term in available for term in ("worldwide", "anywhere", "global", "all countries")):
        return True

    requested_tokens = {
        token for token in re.split(r"[^a-z0-9]+", requested) if len(token) > 1
    }
    available_tokens = {
        token for token in re.split(r"[^a-z0-9]+", available) if len(token) > 1
    }
    return bool(requested_tokens.intersection(available_tokens))


def _normalize_job(
    raw_job: dict[str, Any],
    resume_text: str | None,
) -> dict[str, Any] | None:
    title = str(raw_job.get("title") or "").strip()
    company = str(raw_job.get("company_name") or "").strip()
    job_url = str(raw_job.get("url") or "").strip()

    if (
        not title
        or not company
        or not job_url.startswith("https://remotive.com/")
    ):
        return None

    description = _html_to_text(str(raw_job.get("description") or ""))
    raw_tags = raw_job.get("tags") or []
    tags = (
        [str(tag).strip() for tag in raw_tags if str(tag).strip()]
        if isinstance(raw_tags, list)
        else []
    )
    job_text = "\n".join(
        part for part in (title, " ".join(tags), description) if part
    )

    result: dict[str, Any] = {
        "id": str(raw_job.get("id") or job_url),
        "title": title,
        "company": company,
        "company_logo": raw_job.get("company_logo"),
        "location": str(raw_job.get("candidate_required_location") or "Remote"),
        "work_mode": "Remote",
        "job_type": str(raw_job.get("job_type") or "Not specified"),
        "category": str(raw_job.get("category") or "Not specified"),
        "salary": str(raw_job.get("salary") or "Not disclosed"),
        "publication_date": raw_job.get("publication_date"),
        "description": description[:DESCRIPTION_MAX_LENGTH],
        "tags": tags,
        "apply_url": job_url,
        "source": "Remotive",
        "source_url": "https://remotive.com/remote-jobs",
    }

    if resume_text and resume_text.strip():
        # Reuse the existing singleton model in matching_engine.py.
        from app.services.matching_engine import analyze_job_match

        analysis = analyze_job_match(resume_text, job_text)
        result.update({
            "semantic_similarity": analysis["semantic_similarity"],
            "skill_match_percentage": analysis["skill_match_percentage"],
            "overall_match_percentage": analysis["overall_match_percentage"],
            "matching_skills": analysis["matching_skills"],
            "missing_skills": analysis["missing_skills"],
        })
    else:
        result.update({
            "semantic_similarity": None,
            "skill_match_percentage": None,
            "overall_match_percentage": None,
            "matching_skills": [],
            "missing_skills": [],
        })

    return result


def search_remotive_jobs(
    search_term: str,
    location: str | None = None,
    resume_text: str | None = None,
    limit: int = 20,
) -> dict[str, Any]:
    """
    Search Remotive listings and optionally rank them against resume text.

    Location filtering is applied to Remotive's candidate eligibility text.
    Resume scores are relevance estimates, not hiring probabilities.
    """
    cleaned_search = (search_term or "").strip()
    if len(cleaned_search) < 2:
        raise ValueError("Enter a job title or keyword with at least 2 characters.")
    if len(cleaned_search) > 100:
        raise ValueError("Search keyword must be 100 characters or fewer.")
    if not isinstance(limit, int) or isinstance(limit, bool) or not 1 <= limit <= MAX_RESULTS:
        raise ValueError(f"Result limit must be between 1 and {MAX_RESULTS}.")

    # Fetch a larger pool before applying the location filter. If we ask the
    # provider for only 10 jobs and then filter out ineligible locations,
    # the user may receive fewer than 10 even when more eligible jobs exist
    # later in the provider response.
    cache_key = cleaned_search.lower()
    payload = _get_cached_payload(cache_key)
    if payload is None:
        raw_jobs = _fetch_remotive_jobs(cleaned_search, MAX_RESULTS)
        payload = {"raw_jobs": raw_jobs}
        _SEARCH_CACHE[cache_key] = (time.monotonic(), payload)

    normalized_jobs: list[dict[str, Any]] = []
    for raw_job in payload["raw_jobs"]:
        candidate_location = str(raw_job.get("candidate_required_location") or "")
        if location and not _location_matches(candidate_location, location):
            continue
        normalized = _normalize_job(raw_job, resume_text)
        if normalized:
            normalized_jobs.append(normalized)

    if resume_text and resume_text.strip():
        normalized_jobs.sort(
            key=lambda job: job.get("overall_match_percentage") or 0,
            reverse=True,
        )

    # The requested limit is applied after location filtering and ranking.
    normalized_jobs = normalized_jobs[:limit]

    return {
        "success": True,
        "source": "Remotive",
        "source_notice": (
            "Listings are provided by Remotive and may be delayed by up to "
            "24 hours. Review the original listing for current details and apply "
            "through its original link. Remotive is credited as the source."
        ),
        "search_term": cleaned_search,
        "location_filter": location or None,
        "resume_matching_enabled": bool(resume_text and resume_text.strip()),
        "total": len(normalized_jobs),
        "jobs": normalized_jobs,
    }
