
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Float,
    Integer,
    DateTime,
    ForeignKey,
    JSON
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class CareerRecommendation(Base):

    __tablename__ = "career_recommendations"

    # Unique recommendation ID
    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    # Associated resume
    resume_id: Mapped[int] = mapped_column(
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Recommended career role
    role: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    # Overall compatibility
    match_percentage: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Semantic similarity score
    semantic_similarity: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Skill coverage percentage
    skill_match_percentage: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Skills already present
    matching_skills: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Skills that need improvement
    missing_skills: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Recommendation ranking
    ranking: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    # Recommendation timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    def __repr__(self):

        return (
            f"<CareerRecommendation("
            f"id={self.id}, "
            f"role='{self.role}', "
            f"ranking={self.ranking})>"
        )
