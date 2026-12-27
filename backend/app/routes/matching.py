
from fastapi import APIRouter, Form, HTTPException, Depends

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.resume import Resume
from app.models.job_analysis import JobAnalysis

from app.services.matching_engine import analyze_job_match


router = APIRouter(
    prefix="/api/v1/matching",
    tags=["AI Job Matching"]
)


@router.post("/analyze")
def analyze_resume_job_match(
    resume_id: int = Form(...),
    job_description: str = Form(...),
    job_title: str = Form(None),
    db: Session = Depends(get_db)
):
    """
    Analyze resume compatibility with a job description
    and permanently save the analysis.
    """

    if not job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job description is required."
        )

    if len(job_description) > 30000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long."
        )

    try:
        resume = db.query(Resume).filter(
            Resume.id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found."
            )

        result = analyze_job_match(
            resume.extracted_text,
            job_description
        )

        analysis = JobAnalysis(
            resume_id=resume.id,
            job_title=job_title,
            job_description=job_description,
            semantic_similarity=result["semantic_similarity"],
            skill_match_percentage=result["skill_match_percentage"],
            overall_match_percentage=result["overall_match_percentage"],
            matching_skills=result["matching_skills"],
            missing_skills=result["missing_skills"]
        )

        db.add(analysis)
        db.commit()
        db.refresh(analysis)

        return {
            "success": True,
            "message": "AI job analysis saved successfully.",
            "analysis_id": analysis.id,
            "resume_id": resume.id,
            "filename": resume.filename,
            "analysis": result
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save job analysis."
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="AI job matching failed."
        )


@router.get("/history/{resume_id}")
def get_matching_history(
    resume_id: int,
    db: Session = Depends(get_db)
):
    """
    Retrieve all saved job matching analyses
    associated with a particular resume.
    """

    try:
        resume = db.query(Resume).filter(
            Resume.id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found."
            )

        analyses = (
            db.query(JobAnalysis)
            .filter(JobAnalysis.resume_id == resume_id)
            .order_by(JobAnalysis.id.desc())
            .all()
        )

        history = []

        for analysis in analyses:
            history.append({
                "analysis_id": analysis.id,
                "resume_id": analysis.resume_id,
                "job_title": analysis.job_title,
                "job_description": analysis.job_description,
                "semantic_similarity": analysis.semantic_similarity,
                "skill_match_percentage": analysis.skill_match_percentage,
                "overall_match_percentage": analysis.overall_match_percentage,
                "matching_skills": analysis.matching_skills or [],
                "missing_skills": analysis.missing_skills or [],
                "created_at": (
                    analysis.created_at.isoformat()
                    if getattr(analysis, "created_at", None)
                    else None
                )
            })

        return {
            "success": True,
            "resume_id": resume_id,
            "filename": resume.filename,
            "total_analyses": len(history),
            "analyses": history
        }

    except HTTPException:
        raise

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve matching history."
        )
