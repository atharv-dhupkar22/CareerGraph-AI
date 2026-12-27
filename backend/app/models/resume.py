
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Text,
    DateTime,
    ForeignKey,
    JSON
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Resume(Base):

    __tablename__ = "resumes"

    # Unique resume ID
    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    # Associated user ID (optional until authentication)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Original PDF filename
    filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    # Extracted resume content
    extracted_text: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    # Extracted technical skills
    skills: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Uploaded PDF size in bytes
    file_size: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    # Upload timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    def __repr__(self):

        return (
            f"<Resume(id={self.id}, "
            f"filename='{self.filename}')>"
        )
