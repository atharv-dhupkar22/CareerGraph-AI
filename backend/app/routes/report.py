
from io import BytesIO
from datetime import datetime, timezone
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether
)

from app.database import get_db
from app.models.resume import Resume
from app.models.job_analysis import JobAnalysis
from app.models.career import CareerRecommendation
from app.models.learning_roadmap import LearningRoadmap


router = APIRouter(
    prefix="/api/v1/reports",
    tags=["PDF Reports"]
)


def safe_text(value):
    """Escape text before inserting it into a PDF paragraph."""
    if value is None:
        return "Not available"

    return escape(str(value))


def format_date(value):
    if not value:
        return "Not available"

    return value.strftime("%d %B %Y, %I:%M %p")


def add_section(story, title, styles):
    story.append(Spacer(1, 7 * mm))
    story.append(Paragraph(safe_text(title), styles["Section"]))
    story.append(Spacer(1, 3 * mm))


@router.get("/resume/{resume_id}")
def download_career_report(
    resume_id: int,
    db: Session = Depends(get_db)
):
    """
    Generate a downloadable PDF report using saved
    resume, matching, recommendation and roadmap data.
    """

    try:
        resume = (
            db.query(Resume)
            .filter(Resume.id == resume_id)
            .first()
        )

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found."
            )

        analyses = (
            db.query(JobAnalysis)
            .filter(JobAnalysis.resume_id == resume_id)
            .order_by(JobAnalysis.created_at.desc())
            .all()
        )

        recommendations = (
            db.query(CareerRecommendation)
            .filter(
                CareerRecommendation.resume_id == resume_id
            )
            .order_by(CareerRecommendation.ranking.asc())
            .all()
        )

        roadmap = (
            db.query(LearningRoadmap)
            .filter(LearningRoadmap.resume_id == resume_id)
            .order_by(LearningRoadmap.created_at.desc())
            .first()
        )

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=18 * mm,
            bottomMargin=18 * mm,
            title="CareerGraph AI Career Analysis",
            author="CareerGraph AI"
        )

        styles = getSampleStyleSheet()

        styles.add(
            ParagraphStyle(
                name="ReportTitle",
                parent=styles["Title"],
                fontName="Helvetica-Bold",
                fontSize=23,
                leading=29,
                textColor=colors.HexColor("#111111"),
                alignment=TA_CENTER,
                spaceAfter=8
            )
        )

        styles.add(
            ParagraphStyle(
                name="Subtitle",
                parent=styles["Normal"],
                fontSize=10,
                leading=15,
                textColor=colors.HexColor("#666666"),
                alignment=TA_CENTER
            )
        )

        styles.add(
            ParagraphStyle(
                name="Section",
                parent=styles["Heading2"],
                fontSize=13,
                leading=17,
                textColor=colors.HexColor("#111111"),
                spaceBefore=8,
                spaceAfter=5
            )
        )

        styles.add(
            ParagraphStyle(
                name="BodyCustom",
                parent=styles["BodyText"],
                fontSize=9,
                leading=14,
                textColor=colors.HexColor("#333333")
            )
        )

        styles.add(
            ParagraphStyle(
                name="SmallCustom",
                parent=styles["BodyText"],
                fontSize=8,
                leading=11,
                textColor=colors.HexColor("#555555")
            )
        )

        story = []

        # Report heading
        story.append(
            Paragraph("CareerGraph AI", styles["ReportTitle"])
        )

        story.append(
            Paragraph(
                "INTELLIGENT CAREER ANALYSIS REPORT",
                styles["Subtitle"]
            )
        )

        story.append(Spacer(1, 10 * mm))

        story.append(
            Paragraph(
                f"<b>Report generated:</b> "
                f"{datetime.now(timezone.utc).strftime('%d %B %Y')}",
                styles["BodyCustom"]
            )
        )

        # Resume information
        add_section(story, "1. Resume Information", styles)

        resume_data = [
            ["Field", "Information"],
            ["Resume ID", str(resume.id)],
            ["Filename", safe_text(resume.filename)],
            ["File size", f"{resume.file_size:,} bytes"],
            ["Uploaded", format_date(resume.created_at)]
        ]

        resume_table = Table(
            resume_data,
            colWidths=[42 * mm, 125 * mm]
        )

        resume_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0),
                 colors.HexColor("#202020")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.4,
                 colors.HexColor("#DDDDDD")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 7),
            ])
        )

        story.append(resume_table)

        # Extracted skills
        add_section(story, "2. Extracted Technical Skills", styles)

        skills = resume.skills or []

        if skills:
            skill_text = ", ".join(
                safe_text(skill)
                for skill in skills
                if isinstance(skill, str)
            )

            story.append(
                Paragraph(skill_text or "No skills extracted.",
                          styles["BodyCustom"])
            )
        else:
            story.append(
                Paragraph(
                    "No technical skills were extracted from this resume.",
                    styles["BodyCustom"]
                )
            )

        # Job analysis
        add_section(story, "3. Job Matching Analysis", styles)

        if analyses:
            for index, analysis in enumerate(analyses, start=1):
                job_title = safe_text(
                    analysis.job_title or "Untitled job"
                )

                story.append(
                    Paragraph(
                        f"<b>{index}. {job_title}</b>",
                        styles["BodyCustom"]
                    )
                )

                score_data = [
                    ["Overall match", "Semantic similarity",
                     "Skill match"],
                    [
                        f"{analysis.overall_match_percentage:.1f}%",
                        f"{analysis.semantic_similarity:.1f}%",
                        f"{analysis.skill_match_percentage:.1f}%"
                    ]
                ]

                score_table = Table(
                    score_data,
                    colWidths=[55 * mm, 55 * mm, 55 * mm]
                )

                score_table.setStyle(
                    TableStyle([
                        ("BACKGROUND", (0, 0), (-1, 0),
                         colors.HexColor("#EEEEEE")),
                        ("FONTNAME", (0, 0), (-1, 0),
                         "Helvetica-Bold"),
                        ("FONTNAME", (0, 1), (-1, 1),
                         "Helvetica"),
                        ("FONTSIZE", (0, 0), (-1, -1), 8),
                        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                        ("GRID", (0, 0), (-1, -1), 0.4,
                         colors.HexColor("#DDDDDD")),
                        ("PADDING", (0, 0), (-1, -1), 6),
                    ])
                )

                story.append(score_table)

                story.append(
                    Paragraph(
                        "<b>Matching skills:</b> "
                        + safe_text(
                            ", ".join(analysis.matching_skills or [])
                        ),
                        styles["SmallCustom"]
                    )
                )

                story.append(
                    Paragraph(
                        "<b>Missing skills:</b> "
                        + safe_text(
                            ", ".join(analysis.missing_skills or [])
                        ),
                        styles["SmallCustom"]
                    )
                )

                story.append(Spacer(1, 4 * mm))

        else:
            story.append(
                Paragraph(
                    "No job matching analyses have been saved yet.",
                    styles["BodyCustom"]
                )
            )

        # Career recommendations
        add_section(story, "4. Career Recommendations", styles)

        if recommendations:
            career_data = [
                ["Rank", "Recommended role", "Match", "Skill match"]
            ]

            for item in recommendations:
                career_data.append([
                    str(item.ranking),
                    safe_text(item.role),
                    f"{item.match_percentage:.1f}%",
                    f"{item.skill_match_percentage:.1f}%"
                ])

            career_table = Table(
                career_data,
                colWidths=[18 * mm, 75 * mm, 35 * mm, 37 * mm],
                repeatRows=1
            )

            career_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0),
                     colors.HexColor("#202020")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("GRID", (0, 0), (-1, -1), 0.4,
                     colors.HexColor("#DDDDDD")),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ])
            )

            story.append(career_table)

        else:
            story.append(
                Paragraph(
                    "No career recommendations have been generated yet.",
                    styles["BodyCustom"]
                )
            )

        # Learning roadmap
        add_section(story, "5. Personalized Learning Roadmap", styles)

        if roadmap:
            story.append(
                Paragraph(
                    f"<b>Target role:</b> "
                    f"{safe_text(roadmap.target_role)}",
                    styles["BodyCustom"]
                )
            )

            story.append(
                Paragraph(
                    f"<b>Status:</b> "
                    f"{'Completed' if roadmap.completed else 'In progress'}",
                    styles["BodyCustom"]
                )
            )

            stages = [
                ("First 30 Days", roadmap.days_30),
                ("Next 60 Days", roadmap.days_60),
                ("Next 90 Days", roadmap.days_90)
            ]

            for stage_name, stage_data in stages:
                story.append(Spacer(1, 3 * mm))

                story.append(
                    Paragraph(
                        f"<b>{stage_name}</b>",
                        styles["BodyCustom"]
                    )
                )

                if isinstance(stage_data, dict):
                    for key, value in stage_data.items():
                        if isinstance(value, list):
                            for task in value:
                                if isinstance(task, dict):
                                    task_text = (
                                        task.get("task")
                                        or task.get("title")
                                        or task.get("description")
                                        or str(task)
                                    )
                                else:
                                    task_text = str(task)

                                story.append(
                                    Paragraph(
                                        "• " + safe_text(task_text),
                                        styles["SmallCustom"]
                                    )
                                )
                        else:
                            story.append(
                                Paragraph(
                                    safe_text(f"{key}: {value}"),
                                    styles["SmallCustom"]
                                )
                            )
                elif isinstance(stage_data, list):
                    for task in stage_data:
                        story.append(
                            Paragraph(
                                "• " + safe_text(task),
                                styles["SmallCustom"]
                            )
                        )
                else:
                    story.append(
                        Paragraph(
                            safe_text(stage_data),
                            styles["SmallCustom"]
                        )
                    )

            required_skills = roadmap.required_skills or []

            story.append(Spacer(1, 3 * mm))
            story.append(
                Paragraph(
                    "<b>Required skills:</b> "
                    + safe_text(", ".join(required_skills)),
                    styles["SmallCustom"]
                )
            )

        else:
            story.append(
                Paragraph(
                    "No learning roadmap has been saved yet.",
                    styles["BodyCustom"]
                )
            )

        # Disclaimer
        story.append(Spacer(1, 12 * mm))

        story.append(
            Paragraph(
                "Disclaimer: CareerGraph AI provides automated "
                "resume and job compatibility analysis. Matching "
                "scores are algorithmic estimates and do not "
                "represent a guarantee of employment.",
                styles["SmallCustom"]
            )
        )

        document.build(story)

        buffer.seek(0)

        filename = f"CareerGraph_AI_Report_{resume_id}.pdf"

        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    except HTTPException:
        raise

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve career report data."
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate PDF career report."
        )
