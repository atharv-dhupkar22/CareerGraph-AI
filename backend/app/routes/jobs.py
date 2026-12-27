"""
CareerGraph AI combined job search API.

Searches Remotive remote listings and Adzuna India listings, merges and
deduplicates results, and optionally ranks them against a saved resume.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.resume import Resume
from app.services.adzuna_service import adzuna_is_configured, search_adzuna_jobs
from app.services.job_service import search_remotive_jobs

router = APIRouter(prefix="/api/v1/jobs", tags=["Job Finder"])


def _deduplicate_jobs(jobs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Remove duplicate title/company combinations while preserving order."""
    unique: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()

    for job in jobs:
        title = str(job.get("title") or "").strip().casefold()
        company = str(job.get("company") or "").strip().casefold()
        key = (title, company)
        if not title or key in seen:
            continue
        seen.add(key)
        unique.append(job)

    return unique


def _add_resume_match(job: dict[str, Any], resume_text: str) -> None:
    """Apply the existing matching engine to a normalized provider listing."""
    from app.services.matching_engine import analyze_job_match

    job_text = "\n".join(
        str(part)
        for part in (
            job.get("title"),
            job.get("company"),
            " ".join(job.get("tags") or []),
            job.get("category"),
            job.get("description"),
        )
        if part
    )
    analysis = analyze_job_match(resume_text, job_text)
    job.update(
        {
            "semantic_similarity": analysis["semantic_similarity"],
            "skill_match_percentage": analysis["skill_match_percentage"],
            "overall_match_percentage": analysis["overall_match_percentage"],
            "matching_skills": analysis["matching_skills"],
            "missing_skills": analysis["missing_skills"],
        }
    )


@router.get("/search")
def search_jobs(
    keyword: str = Query(..., min_length=2, max_length=100),
    location: str | None = Query(default=None, min_length=2, max_length=100),
    resume_id: int | None = Query(default=None, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Search both providers and optionally rank results against a saved resume."""
    resume_text: str | None = None

    if resume_id is not None:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if resume is None:
            raise HTTPException(status_code=404, detail="Resume ID was not found.")
        resume_text = (resume.extracted_text or "").strip()
        if not resume_text:
            raise HTTPException(
                status_code=422,
                detail="The selected resume does not contain extracted text.",
            )

    provider_errors: list[str] = []
    combined_jobs: list[dict[str, Any]] = []
    providers_used: list[str] = []

    # Remotive is a remote-only source. Its service handles its own eligibility
    # filter and six-hour cache.
    try:
        remotive_result = search_remotive_jobs(
            search_term=keyword,
            location=location,
            resume_text=resume_text,
            limit=limit,
        )
        combined_jobs.extend(remotive_result.get("jobs", []))
        if remotive_result.get("source"):
            providers_used.append("Remotive")
    except Exception as exc:
        provider_errors.append(f"Remotive: {str(exc)}")

    # Adzuna provides India listings. Its credentials remain in backend/.env.
    if adzuna_is_configured():
        try:
            adzuna_jobs = search_adzuna_jobs(
                search_term=keyword,
                location=location,
                limit=limit,
            )
            if resume_text:
                for job in adzuna_jobs:
                    _add_resume_match(job, resume_text)
            combined_jobs.extend(adzuna_jobs)
            if adzuna_jobs:
                providers_used.append("Adzuna")
        except Exception as exc:
            provider_errors.append(f"Adzuna: {str(exc)}")

    combined_jobs = _deduplicate_jobs(combined_jobs)

    if resume_text:
        combined_jobs.sort(
            key=lambda job: float(job.get("overall_match_percentage") or 0),
            reverse=True,
        )

    combined_jobs = combined_jobs[:limit]

    if not combined_jobs and provider_errors:
        raise HTTPException(
            status_code=502,
            detail="Job providers could not return listings. " + " | ".join(provider_errors),
        )

    if not adzuna_is_configured():
        notice = (
            "Showing Remotive remote listings. Adzuna is not configured yet; "
            "add ADZUNA_APP_ID and ADZUNA_APP_KEY to backend/.env and restart "
            "the backend to include India-focused listings."
        )
    else:
        notice = (
            "Listings are combined from Remotive (remote roles) and Adzuna "
            "(India job search). Availability depends on each provider's results."
        )

    if provider_errors:
        notice += " Some providers were unavailable: " + " | ".join(provider_errors)

    return {
        "success": True,
        "source": " + ".join(providers_used) if providers_used else "No provider results",
        "source_notice": notice,
        "source_url": "https://www.adzuna.in/",
        "search_term": keyword,
        "location_filter": location,
        "resume_matching_enabled": bool(resume_text),
        "total": len(combined_jobs),
        "providers": providers_used,
        "jobs": combined_jobs,
    }
