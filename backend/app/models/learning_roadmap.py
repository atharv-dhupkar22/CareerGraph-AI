
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    ForeignKey
)

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class LearningRoadmap(Base):

    __tablename__ = "learning_roadmaps"

    # Unique roadmap ID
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

    # Target career role
    target_role: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    # First 30-day learning plan
    days_30: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict
    )

    # 60-day learning plan
    days_60: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict
    )

    # 90-day learning plan
    days_90: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict
    )

    # Required skills
    required_skills: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
        default=list
    )

    # Roadmap completion status
    completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    # Roadmap creation timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    def __repr__(self):

        return (
            f"<LearningRoadmap("
            f"id={self.id}, "
            f"target_role='{self.target_role}')>"
        )
