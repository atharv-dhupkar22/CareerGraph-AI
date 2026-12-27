
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.resume import Resume
from app.models.job_analysis import JobAnalysis
from app.models.career import CareerRecommendation
from app.models.learning_roadmap import LearningRoadmap


router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Dashboard"]
)


@router.get("/overview")
def get_dashboard_overview(
    db: Session = Depends(get_db)
):
    """
    Return real dashboard statistics, latest resume,
    extracted skills and recent career activities.
    """

    try:
        # Database statistics
        total_resumes = db.query(Resume).count()
        total_analyses = db.query(JobAnalysis).count()
        total_recommendations = db.query(
            CareerRecommendation
        ).count()
        total_roadmaps = db.query(LearningRoadmap).count()

        # Latest uploaded resume
        latest_resume = (
            db.query(Resume)
            .order_by(Resume.created_at.desc())
            .first()
        )

        latest_resume_data = None
        skill_profile = []

        if latest_resume:
            latest_resume_data = {
                "resume_id": latest_resume.id,
                "filename": latest_resume.filename,
                "created_at": (
                    latest_resume.created_at.isoformat()
                    if latest_resume.created_at else None
                )
            }

            # Use actual extracted resume skills.
            # No artificial skill percentages are generated.
            skill_profile = [
                {"name": skill}
                for skill in (latest_resume.skills or [])
                if isinstance(skill, str) and skill.strip()
            ]

        # Fetch recent records from all activity tables
        recent_resumes = (
            db.query(Resume)
            .order_by(Resume.created_at.desc())
            .limit(5)
            .all()
        )

        recent_analyses = (
            db.query(JobAnalysis)
            .order_by(JobAnalysis.created_at.desc())
            .limit(5)
            .all()
        )

        recent_recommendations = (
            db.query(CareerRecommendation)
            .order_by(CareerRecommendation.created_at.desc())
            .limit(5)
            .all()
        )

        recent_roadmaps = (
            db.query(LearningRoadmap)
            .order_by(LearningRoadmap.created_at.desc())
            .limit(5)
            .all()
        )

        activities = []

        for resume in recent_resumes:
            activities.append({
                "type": "resume",
                "title": "Resume uploaded",
                "detail": resume.filename,
                "record_id": resume.id,
                "created_at": (
                    resume.created_at.isoformat()
                    if resume.created_at else None
                ),
                "_sort_date": resume.created_at
            })

        for analysis in recent_analyses:
            activities.append({
                "type": "job_analysis",
                "title": "Job analysis completed",
                "detail": analysis.job_title or "Job compatibility analysis",
                "record_id": analysis.id,
                "created_at": (
                    analysis.created_at.isoformat()
                    if analysis.created_at else None
                ),
                "_sort_date": analysis.created_at
            })

        for recommendation in recent_recommendations:
            activities.append({
                "type": "career",
                "title": "Career recommendation generated",
                "detail": recommendation.role,
                "record_id": recommendation.id,
                "created_at": (
                    recommendation.created_at.isoformat()
                    if recommendation.created_at else None
                ),
                "_sort_date": recommendation.created_at
            })

        for roadmap in recent_roadmaps:
            activities.append({
                "type": "roadmap",
                "title": "Learning roadmap generated",
                "detail": roadmap.target_role,
                "record_id": roadmap.id,
                "created_at": (
                    roadmap.created_at.isoformat()
                    if roadmap.created_at else None
                ),
                "_sort_date": roadmap.created_at
            })

        # Sort activities newest first
        activities.sort(
            key=lambda item: (
                item["_sort_date"] is not None,
                item["_sort_date"]
            ),
            reverse=True
        )

        # Remove internal sorting field
        recent_activities = []

        for activity in activities[:8]:
            activity.pop("_sort_date", None)
            recent_activities.append(activity)

        return {
            "success": True,
            "statistics": {
                "total_resumes": total_resumes,
                "total_analyses": total_analyses,
                "total_recommendations": total_recommendations,
                "total_roadmaps": total_roadmaps
            },
            "latest_resume": latest_resume_data,
            "skill_profile": skill_profile,
            "recent_activities": recent_activities
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve dashboard information."
        )
