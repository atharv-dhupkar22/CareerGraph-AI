
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    JSON
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class JobAnalysis(Base):

    __tablename__ = "job_analyses"

    # Unique analysis ID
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

    # Job title
    job_title: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )

    # Complete job description
    job_description: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    # AI semantic similarity score
    semantic_similarity: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Skill matching percentage
    skill_match_percentage: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Overall compatibility score
    overall_match_percentage: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    # Skills found in the resume
    matching_skills: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Skills missing from the resume
    missing_skills: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Analysis timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    def __repr__(self):

        return (
            f"<JobAnalysis(id={self.id}, "
            f"resume_id={self.resume_id}, "
            f"score={self.overall_match_percentage})>"
        )
