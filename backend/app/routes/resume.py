
from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.resume import Resume

from app.services.resume_parser import (
    extract_text_from_pdf,
    analyze_resume
)


router = APIRouter(
    prefix="/api/v1/resume",
    tags=["Resume Analysis"]
)


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload, analyze and permanently save a PDF resume.
    """

    # 1. Validate filename
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    # 2. Validate content type
    if file.content_type not in (
        "application/pdf",
        "application/octet-stream"
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF content type."
        )

    try:
        # 3. Read uploaded PDF (maximum 5 MB)
        file_bytes = await file.read(5 * 1024 * 1024 + 1)

        if len(file_bytes) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Resume must not exceed 5 MB."
            )

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded resume is empty."
            )

        # 4. Extract text from PDF
        extracted_text = extract_text_from_pdf(file_bytes)

        # 5. Analyze extracted text
        resume_data = analyze_resume(extracted_text)

        # 6. Validate extraction
        if not extracted_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in the uploaded PDF."
            )

        # 7. Save resume in PostgreSQL
        new_resume = Resume(
            filename=file.filename,
            extracted_text=extracted_text,
            skills=resume_data["skills"],
            file_size=len(file_bytes)
        )

        db.add(new_resume)
        db.commit()
        db.refresh(new_resume)

        # 8. Return extracted information at the top level
        # Also preserve the nested data object for compatibility.
        return {
            "success": True,
            "message": "Resume uploaded and analyzed successfully.",
            "resume_id": new_resume.id,
            "filename": new_resume.filename,
            "file_size": new_resume.file_size,

            # Frontend-compatible fields
            "email": resume_data["email"],
            "phone": resume_data["phone"],
            "skills": resume_data["skills"],
            "total_characters": resume_data["total_characters"],

            # Backward-compatible nested response
            "data": {
                "email": resume_data["email"],
                "phone": resume_data["phone"],
                "skills": resume_data["skills"],
                "total_characters": resume_data["total_characters"]
            }
        }

    except HTTPException:
        db.rollback()
        raise

    except ValueError as error:
        db.rollback()

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save resume in PostgreSQL."
        )

    except Exception as error:
        db.rollback()

        print(f"Resume processing error: {error}")

        raise HTTPException(
            status_code=500,
            detail="Resume processing failed."
        )

    finally:
        await file.close()
