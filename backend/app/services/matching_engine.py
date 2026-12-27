
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

from app.services.resume_parser import extract_skills


# Load the model once when the service is initialized.
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

model = SentenceTransformer(MODEL_NAME)


def calculate_semantic_similarity(
    resume_text: str,
    job_description: str
) -> float:

    """
    Compare resume and job description using embeddings.
    """

    embeddings = model.encode(
        [resume_text, job_description],
        normalize_embeddings=True
    )

    similarity = cosine_similarity(
        [embeddings[0]],
        [embeddings[1]]
    )[0][0]

    # Convert similarity into a percentage.
    score = float(similarity) * 100

    return round(max(0, min(score, 100)), 2)


def analyze_skill_gap(
    resume_text: str,
    job_description: str
) -> dict:

    """
    Identify matching and missing technical skills.
    """

    resume_skills = extract_skills(resume_text)

    required_skills = extract_skills(job_description)

    matching_skills = [
        skill for skill in required_skills
        if skill in resume_skills
    ]

    missing_skills = [
        skill for skill in required_skills
        if skill not in resume_skills
    ]

    if required_skills:

        skill_score = (
            len(matching_skills) / len(required_skills)
        ) * 100

    else:
        skill_score = 0

    return {
        "resume_skills": resume_skills,
        "required_skills": required_skills,
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "skill_match_percentage": round(skill_score, 2)
    }


def analyze_job_match(
    resume_text: str,
    job_description: str
) -> dict:

    """
    Generate complete AI job compatibility analysis.
    """

    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    if not job_description.strip():
        raise ValueError("Job description cannot be empty.")

    semantic_score = calculate_semantic_similarity(
        resume_text,
        job_description
    )

    skill_analysis = analyze_skill_gap(
        resume_text,
        job_description
    )

    skill_score = skill_analysis[
        "skill_match_percentage"
    ]

    # Weighted compatibility score.
    overall_score = (
        semantic_score * 0.60
        + skill_score * 0.40
    )

    return {
        "semantic_similarity": semantic_score,
        "skill_match_percentage": skill_score,
        "overall_match_percentage": round(
            overall_score, 2
        ),
        **skill_analysis
    }
