
import traceback

from fastapi import APIRouter, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.resume import Resume
from app.models.career import CareerRecommendation
from app.models.learning_roadmap import LearningRoadmap

from app.services.recommendation_engine import recommend_career_roles
from app.services.roadmap_engine import generate_learning_roadmap


router = APIRouter(
    prefix="/api/v1/career",
    tags=["Career Recommendations"]
)


@router.post("/recommend")
def generate_career_recommendations(
    resume_id: int = Form(...),
    db: Session = Depends(get_db)
):
    try:
        # Step 1: Retrieve saved resume
        resume = db.query(Resume).filter(
            Resume.id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found."
            )

        if not resume.extracted_text:
            raise HTTPException(
                status_code=400,
                detail="Saved resume contains no extracted text."
            )

        # Step 2: Generate career recommendations
        recommendations = recommend_career_roles(
            resume.extracted_text
        )

        if not recommendations:
            raise HTTPException(
                status_code=400,
                detail="No career recommendations generated."
            )

        # Step 3: Save career recommendations
        saved_recommendations = []

        for ranking, recommendation in enumerate(
            recommendations, start=1
        ):
            career_record = CareerRecommendation(
                resume_id=resume_id,
                role=recommendation["role"],
                match_percentage=recommendation["match_percentage"],
                semantic_similarity=recommendation["semantic_similarity"],
                skill_match_percentage=recommendation["skill_match_percentage"],
                matching_skills=recommendation["matching_skills"],
                missing_skills=recommendation["missing_skills"],
                ranking=ranking
            )

            db.add(career_record)

            saved_recommendations.append({
                "ranking": ranking,
                "role": recommendation["role"],
                "match_percentage": recommendation["match_percentage"],
                "semantic_similarity": recommendation["semantic_similarity"],
                "skill_match_percentage": recommendation["skill_match_percentage"],
                "matching_skills": recommendation["matching_skills"],
                "missing_skills": recommendation["missing_skills"]
            })

        # Step 4: Generate roadmap for the top role
        top_recommendation = recommendations[0]

        roadmap_result = generate_learning_roadmap(
            top_recommendation["missing_skills"],
            top_recommendation["role"]
        )

        # IMPORTANT:
        # Roadmap engine returns days_30, days_60 and days_90
        # inside the nested "roadmap" dictionary.
        roadmap_data = roadmap_result["roadmap"]

        days_30 = roadmap_data["days_30"]
        days_60 = roadmap_data["days_60"]
        days_90 = roadmap_data["days_90"]

        # Step 5: Save learning roadmap
        roadmap_record = LearningRoadmap(
            resume_id=resume_id,
            target_role=top_recommendation["role"],
            days_30=days_30,
            days_60=days_60,
            days_90=days_90,
            required_skills=top_recommendation["missing_skills"]
        )

        db.add(roadmap_record)

        # Step 6: Commit all records together
        db.commit()

        db.refresh(roadmap_record)

        return {
            "success": True,
            "message": "Career recommendations and learning roadmap saved successfully.",
            "resume_id": resume_id,
            "total_recommendations": len(saved_recommendations),
            "recommendations": saved_recommendations,
            "roadmap": {
                "roadmap_id": roadmap_record.id,
                "target_role": roadmap_record.target_role,
                "message": roadmap_result["message"],
                "days_30": roadmap_record.days_30,
                "days_60": roadmap_record.days_60,
                "days_90": roadmap_record.days_90,
                "required_skills": roadmap_record.required_skills
            }
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        print("\n========== CAREER DATABASE ERROR ==========")
        traceback.print_exc()
        print("============================================\n")

        raise HTTPException(
            status_code=500,
            detail="Unable to save career recommendations or learning roadmap."
        )

    except Exception as error:
        db.rollback()

        print("\n========== CAREER RECOMMENDATION ERROR ==========")
        traceback.print_exc()
        print("=================================================\n")

        raise HTTPException(
            status_code=500,
            detail=f"Career recommendation failed: {str(error)}"
        )


@router.get("/history/{resume_id}")
def get_career_history(
    resume_id: int,
    db: Session = Depends(get_db)
):
    try:
        resume = db.query(Resume).filter(
            Resume.id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found."
            )

        recommendations = (
            db.query(CareerRecommendation)
            .filter(
                CareerRecommendation.resume_id == resume_id
            )
            .order_by(
                CareerRecommendation.created_at.desc(),
                CareerRecommendation.ranking.asc()
            )
            .all()
        )

        roadmaps = (
            db.query(LearningRoadmap)
            .filter(
                LearningRoadmap.resume_id == resume_id
            )
            .order_by(
                LearningRoadmap.created_at.desc()
            )
            .all()
        )

        return {
            "success": True,
            "resume_id": resume_id,
            "total_recommendations": len(recommendations),

            "recommendations": [
                {
                    "id": item.id,
                    "role": item.role,
                    "ranking": item.ranking,
                    "match_percentage": item.match_percentage,
                    "semantic_similarity": item.semantic_similarity,
                    "skill_match_percentage": item.skill_match_percentage,
                    "matching_skills": item.matching_skills,
                    "missing_skills": item.missing_skills,
                    "created_at": (
                        item.created_at.isoformat()
                        if item.created_at else None
                    )
                }
                for item in recommendations
            ],

            "total_roadmaps": len(roadmaps),

            "roadmaps": [
                {
                    "id": item.id,
                    "target_role": item.target_role,
                    "days_30": item.days_30,
                    "days_60": item.days_60,
                    "days_90": item.days_90,
                    "required_skills": item.required_skills,
                    "completed": item.completed,
                    "created_at": (
                        item.created_at.isoformat()
                        if item.created_at else None
                    )
                }
                for item in roadmaps
            ]
        }

    except HTTPException:
        raise

    except Exception:
        print("\n========== CAREER HISTORY ERROR ==========")
        traceback.print_exc()
        print("===========================================\n")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve career history."
        )
