
import fitz
import re


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extract text from all pages of an uploaded PDF.
    """

    try:
        document = fitz.open(
            stream=file_bytes,
            filetype="pdf"
        )

        extracted_text = []

        for page in document:
            extracted_text.append(page.get_text())

        document.close()

        text = "\n".join(extracted_text)

        if not text.strip():
            raise ValueError(
                "No readable text found in PDF."
            )

        return text

    except Exception as error:
        raise ValueError(
            f"PDF extraction failed: {error}"
        )


def extract_email(text: str):
    """
    Extract email address from resume.
    """

    pattern = r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}"

    match = re.search(pattern, text)

    return match.group(0) if match else None


def extract_phone(text: str):
    """
    Extract an Indian-style mobile number.
    """

    pattern = r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)"

    match = re.search(pattern, text)

    return match.group(0) if match else None


def extract_skills(text: str):
    """
    Identify technical skills using keyword matching.
    """

    skills_database = [
        "Python",
        "Java",
        "JavaScript",
        "TypeScript",
        "React",
        "Next.js",
        "Angular",
        "Node.js",
        "FastAPI",
        "Django",
        "Flask",
        "SQL",
        "PostgreSQL",
        "MySQL",
        "MongoDB",
        "Machine Learning",
        "Deep Learning",
        "Artificial Intelligence",
        "NLP",
        "TensorFlow",
        "PyTorch",
        "Pandas",
        "NumPy",
        "Scikit-learn",
        "Power BI",
        "Tableau",
        "AWS",
        "Docker",
        "Git",
        "GitHub",
        "HTML",
        "CSS",
        "Tailwind CSS",
        "REST API",
        "FAISS",
        "Elasticsearch"
    ]

    text_lower = text.lower()

    found_skills = []

    for skill in skills_database:

        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(skill.lower())
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, text_lower):
            found_skills.append(skill)

    return found_skills


def analyze_resume(text: str):
    """
    Generate basic structured resume information.
    """

    return {
        "email": extract_email(text),
        "phone": extract_phone(text),
        "skills": extract_skills(text),
        "total_characters": len(text),
        "extracted_text": text
    }
